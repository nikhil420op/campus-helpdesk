import React from "react";

// An autumn campus drawn in layers, with the roofline anchored to the lower edge.
const wings = [0, 1, 2, 3, 4];
function Wing({ x }) {
  return (
    <g transform={"translate(" + x + " 0)"}>
      <path fill="#a84d32" d="M-5 154l21-30h146l15 30z" />
      <path fill="#f4af71" d="M0 153h172v85H0z" />
      <path fill="#cc633d" d="M0 159h172v5H0zM0 195h172v3H0z" />
      <path fill="#fff1c9" d="M-5 151h182v6H-5zM0 192h172v3H0z" />
      {wings.map((n) => (
        <g key={n} transform={"translate(" + (15 + n * 31) + " 0)"}>
          {[169, 203].map((y) => (
            <g key={y} transform={"translate(0 " + y + ")"}>
              <path d="M0 18V5a6 6 0 0 1 12 0v13z" fill="#7c4034" />
              <path d="M6 0v18M0 7h12" stroke="#cf7956" strokeWidth="1.4" />
              <path d="M-2 18h16v2H-2z" fill="#ffe7ac" />
            </g>
          ))}
        </g>
      ))}
    </g>
  );
}
function Tree({ x, y = 230, h, c = 0 }) {
  const [sun, shade] = [
    ["#d35e30", "#b4492c"],
    ["#f8a638", "#e67c20"],
    ["#aa4430", "#87392d"],
    ["#f08238", "#d15a2a"],
    ["#a7763f", "#885431"],
  ][c];
  return (
    <g transform={"translate(" + x + " " + y + ") scale(" + h / 100 + ")"}>
      <path
        fill={sun}
        d="M0-100c-16 0-22 18-23 30-13 14-11 35-2 42 11 13 40 12 50-1q13-15 0-39C21-89 13-100 0-100"
      />
      <path
        fill={shade}
        d="M0-100c15 16 11 36 3 48-10 18-23 19-33 17 7 24 48 23 56 5 6-9 7-24-1-38C21-89 13-100 0-100"
      />
      <path
        d="M0 0v-74M0-46l-15-15M0-34l15-18M0-61l9-10"
        fill="none"
        stroke="#67372a"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
    </g>
  );
}
export default function Skyline() {
  return (
    <svg
      className="skyline"
      viewBox="0 0 1200 230"
      fill="none"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="distant" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#ffe3be" stopOpacity="0" />
          <stop offset=".4" stopColor="#f2b781" />
          <stop offset="1" stopColor="#ecaa73" />
        </linearGradient>
        <linearGradient id="near" x1="0" y1="0" x2="1" y2="0">
          <stop stopColor="#edb178" stopOpacity="0" />
          <stop offset=".28" stopColor="#df8e56" />
          <stop offset="1" stopColor="#da7047" />
        </linearGradient>
        <linearGradient id="sunlight" x2="0" y2="1">
          <stop stopColor="#ffbd61" />
          <stop offset="1" stopColor="#ffdc94" />
        </linearGradient>
      </defs>
      <circle cx="568" cy="140" r="119" fill="#ffe0a3" opacity=".54" />
      <circle cx="568" cy="140" r="99" fill="url(#sunlight)" />
      <g fill="#fff8e4">
        <path d="M116 96q7-8 24-8c3-18 21-20 28-16 17-28 48-22 57 1 18-3 30 1 34 14 11 0 26 1 29 9z" />
        <path d="M600 79q8-10 27-9c4-14 21-18 30-15 13-25 44-29 57-3 20-10 43 3 44 17q17-1 29 10z" />
        <path d="M43 132q13-10 28-7 16-24 38-4 20-5 34 11zM481 100q9-9 18-7 13-16 28-4 18-2 27 11z" />
      </g>
      <g stroke="#995237" strokeWidth="2.4" strokeLinecap="round">
        <path d="M288 51q8 0 13 7 3-8 13-10m-53-9q5-1 9 4 3-5 9-6m38 34q7 0 11 5 3-6 10-7M544 64q5 0 8 5 4-6 10-6" />
      </g>
      <path
        fill="url(#distant)"
        d="M0 211Q109 163 189 144T364 155T586 148Q695 76 850 102Q919 106 1018 160T1196 231H0z"
      />
      <path
        fill="url(#near)"
        d="M0 231Q109 209 200 166T373 174T637 159T850 138Q972 150 1102 231z"
      />
      <g fill="#db8149">
        {[
          134, 158, 175, 197, 216, 236, 650, 667, 687, 713, 731, 757, 784, 800,
          822, 849, 863, 883, 902, 921,
        ].map((x, i) => (
          <ellipse
            key={x}
            cx={x}
            cy={185 + 14 * Math.cos(i)}
            rx="23"
            ry={29 + (i % 4) * 5}
          />
        ))}
      </g>
      <Wing x={219} />
      <Wing x={495} />
      <g transform="translate(444 0)">
        <path fill="#93432e" d="M-44 150V99h88v51z" />
        <path fill="#9d412a" d="M-42 78l42-43 43 43z" />
        <path fill="#ca572d" d="M-42 78l42-43 14 43z" />
        <path d="M0 42V12" stroke="#703629" strokeWidth="2.5" />
        <circle cy="12" r="2.5" fill="#703629" />
        <path
          d="M1 15q10-5 19-1t17-1l-6 8 6 6q-8 6-18 1t-18 1z"
          fill="#c84627"
        />
        <path fill="#faaf67" d="M-34 78h68v62h-68z" />
        <path fill="#c46333" d="M24 78h10v64H24z" />
        <path
          fill="#fff1c5"
          d="M-41 77h82v6h-82zM-31 86h4v44h-4zM17 86h4v44h-4z"
        />
        <circle
          cx="-5"
          cy="103"
          r="17.5"
          fill="#fff4ce"
          stroke="#853c2a"
          strokeWidth="3"
        />
        <path
          stroke="#743322"
          strokeWidth="2.6"
          strokeLinecap="round"
          d="M-5 91v12l8 5"
        />
        <path d="M-99 160L-5 118l100 42v70h-194z" fill="#963f2b" />
        <path d="M-102 162l97-44 103 44v6h-200z" fill="#ffe8b6" />
        <path d="M-78 157l73-33 79 33z" fill="#e88845" />
        <path d="M-56 153l51-23 56 23z" fill="#bf5b34" />
        <circle cx="-5" cy="144" r="6" fill="#ffe5a7" />
        <path fill="#562e26" d="M-22 227v-29a17 17 0 1 1 34 0v29z" />
        <path d="M-5 181v43m-17-26h34" stroke="#b8623a" strokeWidth="2" />
        {[-86, -63, -34, 24, 53, 80].map((x) => (
          <g key={x} transform={"translate(" + x + " 0)"}>
            <path fill="#ffdf9c" d="M-8 168h16v6H5v41h3v5H-8v-5h3v-41h-3z" />
            <path fill="#e8a05b" d="M1 174h4v41H1z" />
          </g>
        ))}
        <path fill="#ffe3a6" d="M-97 220H94v4h-191zM-104 226h205v4h-205z" />
      </g>
      <Tree x={134} h={58} c={1} />
      <Tree x={182} h={102} c={0} />
      <Tree x={246} h={80} c={1} />
      <Tree x={305} h={57} c={2} />
      <Tree x={585} h={63} c={1} />
      <Tree x={641} h={102} c={3} />
      <Tree x={708} h={142} c={2} />
      <Tree x={769} h={111} c={1} />
      <Tree x={827} h={135} c={0} />
      <Tree x={884} h={88} c={1} />
      <Tree x={925} h={65} c={2} />
      <path
        fill="#a44126"
        d="M69 231q20-26 41-14 16-28 44-11 30-22 62 5 34-19 60 4 32-16 60 16M538 231q21-24 45-16 19-31 51-10 37-34 64-3 37-38 77 2 36-33 75-9q23-19 52 13 32-15 55 6 23-5 43 17"
      />
      <path
        fill="#6d3727"
        d="M103 231q30-19 51-8 16-18 40-7 26-14 46 1 21-10 42 2 35-10 53 12M578 231q23-19 52-9 25-28 51-7 25-24 58-3 16-13 41-3 45-27 70-4q24-3 31 10 22-5 35 3 16-6 38 13"
      />
    </svg>
  );
}
