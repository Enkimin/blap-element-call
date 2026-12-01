/*
Copyright 2026 Element Creations Ltd.

SPDX-License-Identifier: AGPL-3.0-only OR LicenseRef-Element-Commercial
Please see LICENSE in the repository root for full details.
*/

import { afterEach, describe, test, expect } from "vitest";
import { type RTCCallIntent } from "matrix-js-sdk/lib/matrixrtc";

import { calculateInitialMuteState } from "./initialMuteState";

test.each<{
  callIntent: RTCCallIntent;
  allowJoinUnmutedViaIntent: boolean;
}>([
  { callIntent: "audio", allowJoinUnmutedViaIntent: false },
  { callIntent: "audio", allowJoinUnmutedViaIntent: true },
  { callIntent: "video", allowJoinUnmutedViaIntent: false },
  { callIntent: "video", allowJoinUnmutedViaIntent: true },
  { callIntent: "unknown", allowJoinUnmutedViaIntent: false },
  { callIntent: "unknown", allowJoinUnmutedViaIntent: true },
])(
  "Should allow to unmute on start if not skipping lobby (callIntent: $callIntent, allowJoinUnmutedViaIntent: $allowJoinUnmutedViaIntent)",
  ({ callIntent, allowJoinUnmutedViaIntent }) => {
    const { audioEnabled, videoEnabled } = calculateInitialMuteState(
      false,
      callIntent,
      allowJoinUnmutedViaIntent,
    );
    expect(audioEnabled).toBe(true);
    expect(videoEnabled).toBe(callIntent !== "audio");
  },
);

test.each<{
  callIntent: RTCCallIntent;
}>([
  { callIntent: "audio" },
  { callIntent: "video" },
  { callIntent: "unknown" },
])(
  "Should always mute on start if skipping lobby and the host does not vouch for the intent (callIntent: $callIntent)",
  ({ callIntent }) => {
    const { audioEnabled, videoEnabled } = calculateInitialMuteState(
      true,
      callIntent,
      false,
    );
    expect(audioEnabled).toBe(false);
    expect(videoEnabled).toBe(false);
  },
);

test.each<{
  callIntent: RTCCallIntent;
}>([
  { callIntent: "audio" },
  { callIntent: "video" },
  { callIntent: "unknown" },
])(
  "Can start unmuted if skipping lobby and the host vouches for the intent (callIntent: $callIntent)",
  ({ callIntent }) => {
    const { audioEnabled, videoEnabled } = calculateInitialMuteState(
      true,
      callIntent,
      true,
    );
    expect(audioEnabled).toBe(true);
    expect(videoEnabled).toBe(callIntent !== "audio");
  },
);

// Blap: the web client asks for the camera to start off with a flag in the URL
describe("blapVideoMuted URL flag", () => {
  afterEach(() => {
    window.location.hash = "";
  });

  test.each<RTCCallIntent>(["video", "unknown"])(
    "starts with the camera off but the microphone on (callIntent: %s)",
    (callIntent) => {
      window.location.hash = "#?roomId=!room:example.org&blapVideoMuted=true";
      expect(calculateInitialMuteState(false, callIntent, false)).toEqual({
        audioEnabled: true,
        videoEnabled: false,
      });
    },
  );

  test.each([
    "#?blapVideoMuted=true",
    "#?blapVideoMuted=true&roomId=!room:example.org",
    "#?roomId=!room:example.org&blapVideoMuted=true&lang=en",
  ])("is read wherever it sits among the parameters (%s)", (hash) => {
    window.location.hash = hash;
    expect(calculateInitialMuteState(false, "video", false).videoEnabled).toBe(
      false,
    );
  });

  test("keeps the camera off in a voice call", () => {
    window.location.hash = "#?blapVideoMuted=true";
    expect(calculateInitialMuteState(false, "audio", false).videoEnabled).toBe(
      false,
    );
  });

  test.each([
    ["the flag is false", "#?blapVideoMuted=false"],
    ["the flag has no value", "#?blapVideoMuted"],
    ["the flag is absent", "#?roomId=!room:example.org"],
    ["there are no parameters", ""],
  ])("leaves the camera on when %s", (_name, hash) => {
    window.location.hash = hash;
    expect(calculateInitialMuteState(false, "video", false).videoEnabled).toBe(
      true,
    );
  });

  test("is not read from the query string, only from the fragment", () => {
    window.history.replaceState(null, "", "/?blapVideoMuted=true");
    expect(calculateInitialMuteState(false, "video", false).videoEnabled).toBe(
      true,
    );
    window.history.replaceState(null, "", "/");
  });
});
