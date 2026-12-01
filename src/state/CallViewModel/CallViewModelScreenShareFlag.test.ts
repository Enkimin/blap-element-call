/*
Copyright 2026 Blap contributors

SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-Element-Commercial
Please see LICENSE in the repository root for full details.
*/

import {
  afterEach,
  beforeEach,
  describe,
  expect,
  onTestFinished,
  test,
  vi,
} from "vitest";
import { BehaviorSubject } from "rxjs";

import { MatrixRTCMode } from "../../config/ConfigOptions";
import { type HostBridge, nullHostBridge } from "../../HostBridge";
import {
  aliceParticipant,
  aliceRtcMember,
  localRtcMember,
} from "../../utils/test-fixtures";
import { constant } from "../Behavior";
import { withCallViewModel } from "./CallViewModelTestUtils";

// Blap: the web client lays the room out around the call while someone shares
// their screen. It learns that from a flag the call writes to localStorage.
describe("the screen share flag for the embedding client", () => {
  // A host that is not the null one is all it takes to count as embedded
  const hostBridge: HostBridge = { ...nullHostBridge };
  const inputs = (
    sharing$: BehaviorSubject<boolean>,
  ): Parameters<ReturnType<typeof withCallViewModel>>[0] => ({
    remoteParticipants$: constant([aliceParticipant]),
    rtcMembers$: constant([localRtcMember, aliceRtcMember]),
    sharingScreen: new Map([[aliceParticipant, sharing$]]),
  });

  // Not afterEach: a call writes the flag once more as it is torn down, which
  // happens after the test's own afterEach hooks
  beforeEach(() => {
    localStorage.clear();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  test("follows screen shares starting and stopping", () => {
    const sharing$ = new BehaviorSubject(false);
    withCallViewModel(MatrixRTCMode.Matrix_2_0)(
      inputs(sharing$),
      (_vm, rtcSession) => {
        const key = `blap:screenshare:${rtcSession.room.roomId}`;
        expect(localStorage.getItem(key)).toBe("0");

        sharing$.next(true);
        expect(localStorage.getItem(key)).toBe("1");

        sharing$.next(false);
        expect(localStorage.getItem(key)).toBe("0");
      },
      { hostBridge },
    );
  });

  test("is cleared when the call ends while someone is still sharing", () => {
    let key: string | undefined;
    // Registered before the call is set up, so it runs after the call is torn down
    onTestFinished(() => {
      expect(localStorage.getItem(key!)).toBe("0");
    });

    withCallViewModel(MatrixRTCMode.Matrix_2_0)(
      inputs(new BehaviorSubject(true)),
      (_vm, rtcSession) => {
        key = `blap:screenshare:${rtcSession.room.roomId}`;
        expect(localStorage.getItem(key)).toBe("1");
      },
      { hostBridge },
    );
  });

  test("is not written when the call runs on its own, outside a client", () => {
    const setItem = vi.spyOn(Storage.prototype, "setItem");
    withCallViewModel(MatrixRTCMode.Matrix_2_0)(
      inputs(new BehaviorSubject(true)),
      (_vm, rtcSession) => {
        expect(
          localStorage.getItem(`blap:screenshare:${rtcSession.room.roomId}`),
        ).toBeNull();
        expect(setItem).not.toHaveBeenCalledWith(
          expect.stringContaining("blap:screenshare"),
          expect.anything(),
        );
      },
    );
  });

  test("does not break the call when storage cannot be written", () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new Error("storage is full");
    });
    const sharing$ = new BehaviorSubject(false);
    withCallViewModel(MatrixRTCMode.Matrix_2_0)(
      inputs(sharing$),
      (vm) => {
        expect(() => sharing$.next(true)).not.toThrow();
        expect(vm.layout$.value.type).toBe("spotlight-portrait");
      },
      { hostBridge },
    );
  });
});
