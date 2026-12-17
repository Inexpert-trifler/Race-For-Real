"use client";

import React, { useRef } from "react";
import { useTranslations } from "use-intl/react";
import { Button, Card, SettingRow } from "@/components/ui";
import { PadGlyph } from "@/components/ui/prompts";
import { useInputMode } from "./input-mode";
import { focusables, useMoveHandler } from "./useFocusNav";
import type { CarDefinition } from "@/lib/cars/car-registry";
import type { TrackInfo } from "@/lib/track-registry";
import { AI_SKILL_DEFAULT, aiSkillLabel } from "@/lib/sim/ai-tuning";
import { raceStartSuffix, type RaceSetup } from "@/lib/sim/race-setup";
import { RaceRules, useRaceDistance } from "./RaceRules";

export interface RaceSetupPanelProps {
  setup: RaceSetup;
  onChange: (patch: Partial<RaceSetup>) => void;
  aiSkill?: number;
  onChangeAiSkill?: (skill: number) => void;
  track: TrackInfo;
  /** Weather and time of day, as a line */
  conditionsLabel?: string;
  car: Pick<CarDefinition, "id" | "quality" | "title" | "badge"> & { color: string };
  /** The player's driver code and colour on the grid (Settings > Display > Driver) */
  playerCode?: string;
  playerColor?: string;
  /** Automatic gearbox disables manual clutch starts */
  autoGearbox?: boolean;
  onOpenCircuit: () => void;
  onOpenConditions?: () => void;
  /** Opens the car browser (named for the Event row it once sat behind) */
  onOpenGarage: () => void;
  onStart: () => void;
}

/** A summary row that opens another panel (circuit, conditions, car); `changeLabel` names its button for screen readers */
const LinkRow: React.FC<{ label: string; value: string; changeLabel?: string; onClick?: () => void; navDefault?: boolean }> = ({
  label,
  value,
  changeLabel,
  onClick,
  navDefault,
}) => {
  const tx = useTranslations("menu.raceSetup");
  return (
    <SettingRow label={label} hint={value}>
      {onClick ? (
        <Button size="sm" variant="secondary" onClick={onClick} data-nav-default={navDefault ? "" : undefined} aria-label={changeLabel}>
          {tx("change")}
        </Button>
      ) : null}
    </SettingRow>
  );
};

/** The race before the lights: the event, the rules (shared with pause), the grid it makes, and the start */
export const RaceSetupPanel: React.FC<RaceSetupPanelProps> = ({
  setup,
  onChange,
  aiSkill = AI_SKILL_DEFAULT,
  onChangeAiSkill,
  track,
  conditionsLabel,
  car,
  autoGearbox = false,
  onOpenCircuit,
  onOpenConditions,
  onOpenGarage,
  onStart,
}) => {
  const { mode, family } = useInputMode();
  const tx = useTranslations("menu.raceSetup");
  const circuitValue = track.layout ? `${track.name} · ${track.layout}` : track.name;
  const conditionsValue = conditionsLabel ?? tx("conditionsAsSet");
  const carValue = tx("carForField", { car: car.title });
  const distance = useRaceDistance(setup.laps, track.lengthM);
  const rootRef = useRef<HTMLDivElement | null>(null);
  const startRef = useRef<HTMLButtonElement | null>(null);
  // The start bar is pinned over the bottom of the setup, so it is never "below" the last rows on screen: down from
  // the lowest row of the setup goes to Start race
  useMoveHandler((dir) => {
    const root = rootRef.current;
    const start = startRef.current;
    const active = document.activeElement as HTMLElement | null;
    if (dir !== "down" || !root || !start || !active || !root.contains(active) || active === start) return false;
    const a = active.getBoundingClientRect();
    const below = focusables(root).some((el) => el !== start && el.getBoundingClientRect().top >= a.bottom - 2);
    if (below) return false;
    start.focus({ preventScroll: true });
    return true;
  });

  return (
    // Rows the cursor lands on scroll clear of the pinned start bar
    <div ref={rootRef} className="flex flex-col gap-3 [&_button]:scroll-mb-28 [&_input]:scroll-mb-28">
      <Card title={tx("event")}>
        <LinkRow navDefault label={tx("circuit")} value={circuitValue} changeLabel={tx("changeCircuit", { value: circuitValue })} onClick={onOpenCircuit} />
        <LinkRow
          label={tx("conditions")}
          value={conditionsValue}
          changeLabel={tx("changeConditions", { value: conditionsValue })}
          onClick={onOpenConditions}
        />
        <LinkRow label={tx("car")} value={carValue} changeLabel={tx("changeCar", { value: carValue })} onClick={onOpenGarage} />
      </Card>

      <RaceRules context="title" setup={setup} onChange={onChange} aiSkill={aiSkill} onChangeAiSkill={onChangeAiSkill} trackLengthM={track.lengthM} autoGearbox={autoGearbox} />

      {/* Pinned to the bottom of the screen while the setup scrolls under it: the start is never below the fold. The
          scrim hides the rows passing behind and below the bar, so nothing shows in the gap under it */}
      <div className="pointer-events-none sticky -bottom-5 z-10 -mt-3 rounded-b-lc-card bg-linear-to-t from-lc-carbon from-70% to-transparent pt-6 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <div data-nav-pinned="" className="pointer-events-auto flex items-center justify-between gap-x-4 rounded-lc-card border border-lc-line bg-lc-carbon py-2.5 pe-2.5 ps-4.5 shadow-lc-pop phone:gap-x-3">
          <span className="flex min-w-0 flex-col gap-0.5">
            <span className="lc-row-label truncate">
              {setup.length === "time"
                ? tx("summaryTime", { minutes: setup.minutes, opponents: setup.opponents })
                : distance
                  ? tx("summaryDistance", { laps: setup.laps, distance, opponents: setup.opponents })
                  : tx("summary", { laps: setup.laps, opponents: setup.opponents })}
            </span>
            <span className="lc-hint truncate phone:hidden">
              {tx(setup.startMode !== "rolling" && setup.launch === "manual" && !autoGearbox ? "aiLineManual" : "aiLine", {
                skill: aiSkillLabel(aiSkill),
                start: raceStartSuffix(setup.startMode, ", "),
              })}
            </span>
          </span>
          <Button ref={startRef} variant="primary" size="lg" onClick={onStart} data-sound="start" prompt={mode === "pad" ? <PadGlyph button="menu" family={family} /> : undefined}>
            {tx("startRace")}
          </Button>
        </div>
      </div>
    </div>
  );
};
