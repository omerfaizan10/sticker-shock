"use client";
import { useId, useState } from "react";
import type { HospitalLite } from "@/lib/model";

export type Origin = { key: string; label: string; lat: number; lon: number };

/**
 * Where distances are measured from: Newark City Hall, any geocoded hospital,
 * or the browser's own location (computed on the device, never sent anywhere).
 */
export default function OriginControl({
  hospitals,
  newark,
  value,
  onChange,
}: {
  hospitals: HospitalLite[];
  newark: { lat: number; lon: number };
  value: Origin;
  onChange: (o: Origin) => void;
}) {
  const id = useId();
  const [status, setStatus] = useState<string>("");
  const placed = hospitals.filter((h) => h.lat !== null && h.lon !== null);

  function pick(key: string) {
    if (key === "newark")
      onChange({ key, label: "Newark City Hall", ...newark });
    else if (key === "me") locate();
    else {
      const h = placed.find((x) => x.id === key);
      if (h)
        onChange({
          key,
          label: h.town ? `${h.name}, ${h.town}` : h.name,
          lat: h.lat!,
          lon: h.lon!,
        });
    }
  }

  function locate() {
    if (!("geolocation" in navigator)) {
      setStatus("This browser does not share a location.");
      return;
    }
    setStatus("Asking the browser for your location...");
    navigator.geolocation.getCurrentPosition(
      (p) => {
        setStatus("");
        onChange({
          key: "me",
          label: "your location",
          lat: p.coords.latitude,
          lon: p.coords.longitude,
        });
      },
      () =>
        setStatus("Location was not shared, so distances stay as they were."),
      { maximumAge: 600000, timeout: 10000 },
    );
  }

  return (
    <div className="field">
      <label htmlFor={`${id}-origin`} className="field-label">
        Distance from
      </label>
      <div className="field-row">
        <select
          id={`${id}-origin`}
          value={value.key === "me" ? "me" : value.key}
          onChange={(e) => pick(e.target.value)}
        >
          <option value="newark">Newark City Hall</option>
          <optgroup label="A hospital in this set">
            {placed.map((h) => (
              <option key={h.id} value={h.id}>
                {h.town ? `${h.town}: ${h.name}` : h.name}
              </option>
            ))}
          </optgroup>
          <option value="me">My location (stays in this browser)</option>
        </select>
      </div>
      {status && (
        <p className="field-note" role="status">
          {status}
        </p>
      )}
    </div>
  );
}
