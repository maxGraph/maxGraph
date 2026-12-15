/*
Copyright 2026-present The maxGraph project Contributors

Licensed under the Apache License, Version 2.0 (the "License");
you may not use this file except in compliance with the License.
You may obtain a copy of the License at

    http://www.apache.org/licenses/LICENSE-2.0

Unless required by applicable law or agreed to in writing, software
distributed under the License is distributed on an "AS IS" BASIS,
WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
See the License for the specific language governing permissions and
limitations under the License.
*/

import { describe, expect, jest, test } from '@jest/globals';
import InternalEvent from '../../../src/view/event/InternalEvent';
import type { Listenable } from '../../../src/types';

describe('addListener', () => {
  test.each(['wheel', 'touchstart', 'touchmove', 'mousedown'])(
    'registers the %s listener as explicitly non passive',
    (eventName) => {
      const element = document.createElement('div');
      const addEventListenerSpy = jest.spyOn(element, 'addEventListener');
      const listener = () => {};

      InternalEvent.addListener(element, eventName, listener);

      expect(addEventListenerSpy).toHaveBeenCalledTimes(1);
      expect(addEventListenerSpy).toHaveBeenCalledWith(eventName, listener, {
        passive: false,
      });
    }
  );

  test('the listener is not registered as passive, so its preventDefault is honored', () => {
    const element = document.createElement('div');
    InternalEvent.addListener(element, 'wheel', (event: Event) => event.preventDefault());

    const event = new Event('wheel', { cancelable: true });
    element.dispatchEvent(event);

    expect(event.defaultPrevented).toBe(true);
  });

  test('tracks the listener so that it can be removed', () => {
    const element: HTMLElement & Listenable = document.createElement('div');
    const listener = jest.fn();

    InternalEvent.addListener(element, 'click', listener);
    expect(element.mxListenerList).toEqual([{ name: 'click', f: listener }]);

    InternalEvent.removeListener(element, 'click', listener);
    expect(element.mxListenerList).toEqual([]);

    element.dispatchEvent(new Event('click'));
    expect(listener).not.toHaveBeenCalled();
  });
});
