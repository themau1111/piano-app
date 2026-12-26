"use client";

import { NOTE_NAMES, PRIMARY_INSTRUMENTS, type Prefs } from "@/lib/prefs";
import { Card } from "../../ui/Card";
import { Label } from "../../ui/Label";
import { Segmented } from "../../ui/Segmented";

export function BasicSection({ pref, onChange }: { pref: Prefs; onChange: (p: Partial<Prefs>) => void }) {
  return (
    <Card title="Lo básico">
      <div className="space-y-6">
        <div>
          <Label>Nombres de las notas</Label>
          <Segmented label="Nombres de las notas" value={pref.locale} onChange={(v) => onChange({ locale: v as Prefs["locale"] })} options={NOTE_NAMES} />
        </div>
        <div>
          <Label>Instrumento principal</Label>
          <Segmented label="Instrumento principal" value={pref.primaryInstrument} onChange={(v) => onChange({ primaryInstrument: v as Prefs["primaryInstrument"] })} options={PRIMARY_INSTRUMENTS} />
        </div>
      </div>
    </Card>
  );
}
