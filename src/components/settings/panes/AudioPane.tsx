"use client";

import React from "react";
import { useTranslations } from "use-intl/react";
import { kerbVolume, masterVolume, mute, spotterVolume } from "../defs";
import { SettingsCard } from "../fields";

/**
 * Settings > Audio: one master volume for every sound, the kerbs' own level, a saved mute, the music's level in each
 * part of the game (and, in Advanced, a switch per track), and the cockpit cues
 */
export function AudioPane() {
  const tx = useTranslations("settings.audio");
  return (
    <SettingsCard title={tx("sound")} rows={[masterVolume, kerbVolume, spotterVolume, mute]} first />
  );
}
