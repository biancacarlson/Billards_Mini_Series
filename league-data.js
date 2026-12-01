// ============================================================
//  WEEKLY UPDATE FILE  -  edit this file each week, then commit.
//
//  1. TEAMS:  replace names here. Order = team number (1-10).
//  2. REGULAR SEASON: each line is ONE GAME. After a game:
//       win:  the winning team's NUMBER
//       left: balls the LOSING team still had on the table
//     like:  win: 5, left: 3
//     (balls left decide ties: please enter it for every game)
//  3. PLAYOFFS (Dec 29): fill in win: (team number) and score,
//     like "2-1" for a best-of-3, at the bottom of this file.
// ============================================================
window.LEAGUE_DATA = {
  teams: [
    {name: "Short Nails Don’t Scratch"},
    {name: "Rack City Le$Beans"},
    {name: "Chalk Dirty To Me"},
    {name: "8 Balls & Eggnog"},
    {name: "Whore Devhours"},
    {name: "Shake ’n Bake"},
    {name: "Emily & Alix"},
    {name: "For The Plot"},
    {name: "Hot Pockets"},
    {name: "Soft Touch"},
  ],

  weeks: [
    {date: "2026-12-01", label: "Dec 1", matches: [
      {slot: "6:00 PM", table: 1, a: 1, b: 5, win: null, left: null},
      {slot: "6:00 PM", table: 2, a: 4, b: 7, win: null, left: null},
      {slot: "6:25 PM", table: 1, a: 7, b: 9, win: null, left: null},
      {slot: "6:25 PM", table: 2, a: 5, b: 6, win: null, left: null},
      {slot: "6:50 PM", table: 1, a: 4, b: 8, win: null, left: null},
      {slot: "6:50 PM", table: 2, a: 1, b: 9, win: null, left: null},
      {slot: "7:15 PM", table: 1, a: 6, b: 8, win: null, left: null},
      {slot: "7:15 PM", table: 2, a: 3, b: 7, win: null, left: null},
      {slot: "7:40 PM", table: 1, a: 3, b: 10, win: null, left: null},
      {slot: "7:40 PM", table: 2, a: 2, b: 6, win: null, left: null},
      {slot: "8:05 PM", table: 1, a: 2, b: 3, win: null, left: null},
      {slot: "8:05 PM", table: 2, a: 8, b: 10, win: null, left: null},
    ]},
    {date: "2026-12-08", label: "Dec 8", matches: [
      {slot: "6:00 PM", table: 1, a: 7, b: 8, win: null, left: null},
      {slot: "6:00 PM", table: 2, a: 1, b: 3, win: null, left: null},
      {slot: "6:25 PM", table: 1, a: 1, b: 6, win: null, left: null},
      {slot: "6:25 PM", table: 2, a: 3, b: 8, win: null, left: null},
      {slot: "6:50 PM", table: 1, a: 3, b: 5, win: null, left: null},
      {slot: "6:50 PM", table: 2, a: 6, b: 7, win: null, left: null},
      {slot: "7:15 PM", table: 1, a: 2, b: 10, win: null, left: null},
      {slot: "7:15 PM", table: 2, a: 5, b: 8, win: null, left: null},
      {slot: "7:40 PM", table: 1, a: 4, b: 6, win: null, left: null},
      {slot: "7:40 PM", table: 2, a: 9, b: 10, win: null, left: null},
      {slot: "8:05 PM", table: 1, a: 5, b: 9, win: null, left: null},
      {slot: "8:05 PM", table: 2, a: 2, b: 4, win: null, left: null},
      {slot: "8:30 PM", table: 1, a: 4, b: 10, win: null, left: null},
      {slot: "8:30 PM", table: 2, a: 2, b: 9, win: null, left: null},
    ]},
    {date: "2026-12-15", label: "Dec 15", matches: [
      {slot: "6:00 PM", table: 1, a: 6, b: 9, win: null, left: null},
      {slot: "6:00 PM", table: 2, a: 3, b: 10, win: null, left: null},
      {slot: "6:25 PM", table: 1, a: 7, b: 10, win: null, left: null},
      {slot: "6:25 PM", table: 2, a: 4, b: 9, win: null, left: null},
      {slot: "6:50 PM", table: 1, a: 3, b: 4, win: null, left: null},
      {slot: "6:50 PM", table: 2, a: 6, b: 10, win: null, left: null},
      {slot: "7:15 PM", table: 1, a: 7, b: 8, win: null, left: null},
      {slot: "7:15 PM", table: 2, a: 1, b: 4, win: null, left: null},
      {slot: "7:40 PM", table: 1, a: 1, b: 2, win: null, left: null},
      {slot: "7:40 PM", table: 2, a: 5, b: 7, win: null, left: null},
      {slot: "8:05 PM", table: 1, a: 1, b: 5, win: null, left: null},
      {slot: "8:05 PM", table: 2, a: 2, b: 8, win: null, left: null},
    ]},
    {date: "2026-12-22", label: "Dec 22", matches: [
      {slot: "6:00 PM", table: 1, a: 8, b: 9, win: null, left: null},
      {slot: "6:00 PM", table: 2, a: 5, b: 10, win: null, left: null},
      {slot: "6:25 PM", table: 1, a: 1, b: 10, win: null, left: null},
      {slot: "6:25 PM", table: 2, a: 4, b: 9, win: null, left: null},
      {slot: "6:50 PM", table: 1, a: 4, b: 5, win: null, left: null},
      {slot: "6:50 PM", table: 2, a: 1, b: 8, win: null, left: null},
      {slot: "7:15 PM", table: 1, a: 3, b: 9, win: null, left: null},
      {slot: "7:15 PM", table: 2, a: 2, b: 5, win: null, left: null},
      {slot: "7:40 PM", table: 1, a: 2, b: 6, win: null, left: null},
      {slot: "7:40 PM", table: 2, a: 1, b: 7, win: null, left: null},
      {slot: "8:05 PM", table: 1, a: 2, b: 7, win: null, left: null},
      {slot: "8:05 PM", table: 2, a: 3, b: 6, win: null, left: null},
    ]},
  ],

  // ONE-PLAYER TEAM (Soft Touch): type a volunteer's name between the quotes to show it on the Info tab.
  // A week with a name has no sign-up button. Week 5 stays locked until you change locked: true to false.
  softTouch: {
    team: 10,
    weeks: [
      {name: "Julia"},
      {name: ""},
      {name: ""},
      {name: ""},
      {name: "", locked: true}
    ]
  },

  playoffs: {
    qf:    [ {win: null, score: ""}, {win: null, score: ""}, {win: null, score: ""}, {win: null, score: ""} ],
    sf:    [ {win: null, score: ""}, {win: null, score: ""} ],
    third: {win: null, score: ""},
    final: {win: null, score: ""}
  },

  // MATCH-NIGHT INFO: shown on the Schedule tab and printed on the saved phone wallpaper (edit here once).
  info: {
    venue: "U31 Bar",
    matchMinutes: 25,
    late: [
      {min: 10, text: "Forfeit first game"},
      {min: 30, text: "Forfeit first two games"}
    ],
    notify: "Bianca or Emily"
  },

  championship: { date: "2026-12-29", label: "Dec 29" }
};
