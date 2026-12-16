#!/usr/bin/env python3
"""Compare two JSON outputs of nullish-scan.eslint.config.mjs, taken before and after a folder PR.

usage: scan-delta.py <before.json> <after.json>

Prints the count of each rule and message id on both sides, then lists the new findings that matter: a
strict-boolean-expressions finding on a falsy-capable type (number, string, nullable boolean, any...) that was not there
before means a check was turned into truthiness where `isNullish` was needed. Exits with 1 when there is one.

`conditionErrorObject` ("object is always truthy") is expected to grow: it comes from `x != null` on an operand the
types declare non-nullable, which was just as always true before. `conditionErrorOther` is listed for a manual look.
"""
import collections
import json
import sys

RULE = '@typescript-eslint/strict-boolean-expressions'
EXPECTED = {'conditionErrorObject'}
TO_REVIEW = {'conditionErrorOther'}


def load(path):
    findings = collections.Counter()
    sites = collections.defaultdict(set)
    for file in json.load(open(path)):
        for message in file['messages']:
            key = (message.get('ruleId'), message.get('messageId'))
            findings[key] += 1
            if message.get('ruleId') == RULE:
                sites[message.get('messageId')].add((file['filePath'], message['line'], message['column']))
    return findings, sites


before, before_sites = load(sys.argv[1])
after, after_sites = load(sys.argv[2])

for key in sorted(set(before) | set(after), key=str):
    delta = after[key] - before[key]
    print(f'{key[0]} / {key[1]}: {before[key]} -> {after[key]} ({delta:+d})')

# Lines move when a file is rewritten, so compare the counts per message id rather than the positions
alarming = []
for message_id in sorted(set(after_sites) - EXPECTED):
    if len(after_sites[message_id]) > len(before_sites.get(message_id, set())):
        alarming.append(message_id)

if alarming:
    print('\nNEW FINDINGS ON FALSY-CAPABLE TYPES OR TO REVIEW:')
    for message_id in alarming:
        print(f'  {message_id}:')
        for file, line, column in sorted(after_sites[message_id]):
            print(f'    {file}:{line}:{column}')
    sys.exit(1 if set(alarming) - TO_REVIEW else 0)
print('\nNo new strict-boolean-expressions finding on a falsy-capable type.')
