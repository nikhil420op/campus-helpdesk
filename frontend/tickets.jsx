import React from "react";
const states = ["All tickets", "Open", "In Progress", "Resolved"];
async function api(path = "", body) {
  const r = await fetch(
    path === "/categories" ? "/api/categories" : "/api/tickets" + path,
    body
      ? {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body),
        }
      : {},
  );
  const d = await r.json();
  if (!r.ok) throw Error(d.error);
  return d;
}
const date = (s, time = false) =>
  new Date(s.replace(" ", "T")).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    ...(time ? { hour: "numeric", minute: "2-digit", second: "2-digit" } : {}),
  });
function Badge({ s }) {
  return (
    <span className={"badge tone" + states.indexOf(s)}>
      <i />
      {s}
    </span>
  );
}
export { states, date, Badge, api };
