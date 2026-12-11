#!/usr/bin/env python3
"""Append the tests and coverage of packages/core to docs/release-history/core-tests.csv.

Usage, from the root of the repository:
  record-core-tests.py --description v0.26.0 --date 2026-12-15             # runs the tests with coverage
  record-core-tests.py --description v0.26.0 --date 2026-12-15 --log FILE  # reads the output of a previous run
  add --dry-run to print the row without writing it, and --replace to measure again a version whose row is the last
  one, when its release is prepared again.
"""
import argparse
import csv
import datetime
import io
import os
import re
import shutil
import subprocess
import sys
import tempfile

try:
    import fcntl  # POSIX only, used to lock the history while it is rewritten
except ImportError:
    fcntl = None

CSV_PATH = 'docs/release-history/core-tests.csv'
TEST_COMMAND = ['npm', 'test', '-w', 'packages/core', '--', '--coverage']
METRICS = ['Statements', 'Branches', 'Functions', 'Lines']


def fail(message):
    sys.exit(f'ERROR: {message}')


def run_tests():
    with tempfile.NamedTemporaryFile('w+', suffix='.log', delete=False) as log_file:
        print(f'Running {" ".join(TEST_COMMAND)}, output in {log_file.name}', file=sys.stderr)
        completed = subprocess.run(TEST_COMMAND, stdout=log_file, stderr=subprocess.STDOUT)
        log_file.seek(0)
        output = log_file.read()
    if completed.returncode != 0:
        fail(f'the tests exited with code {completed.returncode}, see {log_file.name}')
    return output, log_file.name


def parse(output):
    output = re.sub(r'\x1b\[[0-9;]*m', '', output)  # colour codes, when FORCE_COLOR is set
    totals = {}
    for label, key in [('Test Suites', 'TestSuites'), ('Tests', 'Tests')]:
        match = re.search(rf'^{label}:\s*(.*?)(\d+) total', output, re.M)
        if not match:
            fail(f'no "{label}:" line in the test output')
        if 'failed' in match.group(1):
            fail(f'failures reported: "{match.group(0)}"')
        totals[key] = match.group(2)
    for metric in METRICS:
        match = re.search(rf'^{metric}\s*:\s*[\d.]+%\s*\(\s*(\d+)/(\d+)\s*\)', output, re.M)
        if not match:
            fail(f'no "{metric}" line in the coverage summary')
        totals[metric + 'Covered'], totals[metric + 'Total'] = match.group(1), match.group(2)
    return totals


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('--description', required=True, help='v<version> for a release')
    parser.add_argument('--date', required=True, help='YYYY-MM-DD, the date of the release tag')
    parser.add_argument('--log', help='output of a previous run of the tests with coverage')
    parser.add_argument('--dry-run', action='store_true')
    parser.add_argument('--replace', action='store_true',
                        help='replace the row with this description, which must be the last one')
    args = parser.parse_args()
    try:
        if not re.fullmatch(r'\d{4}-\d{2}-\d{2}', args.date):
            raise ValueError
        datetime.date.fromisoformat(args.date)
    except ValueError:
        fail(f'--date must be a valid YYYY-MM-DD date, got "{args.date}"')

    with open(CSV_PATH, newline='') as csv_file:
        original_content = csv_file.read()
    reader = csv.DictReader(io.StringIO(original_content, newline=''))
    header, rows = reader.fieldnames, list(reader)
    if args.replace:
        if not rows or rows[-1]['Description'] != args.description:
            fail(f'--replace: the last row of {CSV_PATH} is not "{args.description}", '
                 'only the last row can be replaced')
        rows = rows[:-1]
    if any(row['Description'] == args.description for row in rows):
        hint = '' if args.replace else ', add --replace if it is the last row and its release is prepared again'
        fail(f'a row "{args.description}" already exists in {CSV_PATH}{hint}')
    if rows and rows[-1]['Date'] > args.date:
        fail(f'{args.date} is older than the last row ({rows[-1]["Date"]}), rows are sorted oldest first')

    if not args.dry_run and fcntl is None:  # checked before the tests run rather than after
        fail('writing the history needs a POSIX system (fcntl), use --dry-run elsewhere')
    if args.log:
        output, run_log = open(args.log, errors='replace').read(), None
    else:
        output, run_log = run_tests()
    row = {'Date': args.date, 'Description': args.description, **parse(output)}
    if not args.dry_run:
        new_content = io.StringIO(newline='')
        writer = csv.DictWriter(new_content, header, lineterminator='\n')
        writer.writeheader()
        writer.writerows(rows + [row])
        # A lock on a separate file, which the replacement below does not change, makes the comparison and the write
        # one step for every run of this script. The new content goes to a temporary file first, so that the history
        # is never left partial: os.replace swaps it in at once.
        # In the git directory: the same for every shell of this clone, whatever TMPDIR says, and never committed
        lock_path = subprocess.run(['git', 'rev-parse', '--git-path', 'core-tests-csv.lock'],
                                   capture_output=True, text=True, check=True).stdout.strip()
        with open(lock_path, 'w') as lock_file:
            fcntl.flock(lock_file, fcntl.LOCK_EX)
            with open(CSV_PATH, newline='') as csv_file:
                if csv_file.read() != original_content:
                    retry = f'add --log {run_log} to reuse this run' if run_log else 'run the command again'
                    fail(f'{CSV_PATH} changed while the tests ran, nothing written: {retry}')
            temporary_path = CSV_PATH + '.tmp'
            try:
                with open(temporary_path, 'w', newline='') as temporary_file:
                    temporary_file.write(new_content.getvalue())
                shutil.copymode(CSV_PATH, temporary_path)
                os.replace(temporary_path, CSV_PATH)
            finally:
                if os.path.exists(temporary_path):
                    os.remove(temporary_path)
    if run_log:
        os.remove(run_log)  # kept when the run, its parsing or the write fails, to investigate or reuse
    csv.DictWriter(sys.stdout, header, lineterminator='\n').writerow(row)


if __name__ == '__main__':
    main()
