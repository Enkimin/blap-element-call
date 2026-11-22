/*
Copyright 2026 Blap contributors

SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-Element-Commercial
Please see LICENSE in the repository root for full details.
*/

import { expect, test, vi } from "vitest";
import { BehaviorSubject } from "rxjs";

import { MatrixRTCMode } from "../../config/ConfigOptions";
import { nullHostBridge } from "../../HostBridge";
import { flushPromises, mockMediaDevices } from "../../utils/test";
import { constant } from "../Behavior";
import { MuteStates } from "../MuteStates";
import { ObservableScope } from "../ObservableScope";
import { withCallViewModel } from "./CallViewModelTestUtils";

// Blap regression test for the Bluetooth headset bug: when the capture device
// disappears and LiveKit cannot restart the track, it mutes the track on its
// own. The mic switch has to follow, or the UI shows "unmuted" while nobody
// hears us and the first tap on the button mutes again.
test("the mic switch follows a mute LiveKit applied on its own, and one tap restores it", async () => {
  const scope = new ObservableScope();
  const device = {
    available$: constant(new Map([["headset", { type: "name", name: "BT" }]])),
    selected$: constant({ id: "headset" }),
    select(): void {},
  };
  const muteStates = new MuteStates(
    scope,
    mockMediaDevices({
      audioInput: device,
    } as unknown as Parameters<typeof mockMediaDevices>[0]),
    { audioEnabled: true, videoEnabled: false },
    nullHostBridge,
  );

  const trackMuted$ = new BehaviorSubject(false);
  // The track reports what LiveKit did with it, as the real one does
  const setEnabled = vi.fn(async (enabled: boolean) => {
    trackMuted$.next(!enabled);
    return Promise.resolve(enabled);
  });

  let done: Promise<void> | undefined;
  withCallViewModel(MatrixRTCMode.Matrix_2_0)(
    { muteStates, localMicrophone: { muted$: trackMuted$, setEnabled } },
    () => {
      done = (async (): Promise<void> => {
        const shown: boolean[] = [];
        const sub = muteStates.audio.enabled$.subscribe((e) => shown.push(e));
        await flushPromises();
        expect(muteStates.audio.enabled$.value).toBe(true);
        setEnabled.mockClear();

        // The headset drops; LiveKit fails to restart the track and mutes it
        trackMuted$.next(true);
        await flushPromises();
        expect(muteStates.audio.enabled$.value).toBe(false);

        // A single tap on the mic button brings the microphone back
        muteStates.audio.setEnabled$.value?.(true);
        await flushPromises();
        expect(setEnabled).toHaveBeenLastCalledWith(true);
        expect(muteStates.audio.enabled$.value).toBe(true);
        expect(trackMuted$.value).toBe(false);
        expect(shown.at(-1)).toBe(true);
        sub.unsubscribe();
      })();
    },
  );
  await done;
  scope.end();
});
