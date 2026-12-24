"use client";

import { useState } from "react";

export function StringListField({
  name,
  label,
  defaultItems = [""],
  addLabel = "Add line",
  rows = 3,
}: {
  name: string;
  label: string;
  defaultItems?: string[];
  addLabel?: string;
  rows?: number;
}) {
  const [items, setItems] = useState(defaultItems.length ? defaultItems : [""]);

  return (
    <div className="ws-form-field">
      <span className="ws-form-label">{label}</span>
      <div className="ws-string-list">
        {items.map((item, idx) => (
          <div key={idx} className="ws-string-list-row">
            <textarea
              name={`${name}[]`}
              rows={rows}
              value={item}
              onChange={(e) => {
                const next = items.slice();
                next[idx] = e.target.value;
                setItems(next);
              }}
            />
            <button
              type="button"
              className="ws-link-btn"
              onClick={() => setItems(items.filter((_, i) => i !== idx))}
              disabled={items.length <= 1}
            >
              Remove
            </button>
          </div>
        ))}
        <button type="button" className="btn btn-secondary ws-form-add-btn" onClick={() => setItems([...items, ""])}>
          + {addLabel}
        </button>
      </div>
    </div>
  );
}
