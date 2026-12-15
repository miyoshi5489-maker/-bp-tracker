/** 洋平トレーニング：色はCSS変数（index.html の :root）に接続。ビルド: npm run build:css */
module.exports={
  content:['./index.html','./friend.html','./friend.js','./tstatus.js','./fplan.js','./gps.js','./swingcard.js','./golfhome.js','./gmap.js','./app.js','./actual.js','./theme.js','./voice.js','./study.js','./auth.js','./plan.js','./exercises.js','./rounds.js','./holemaps.js','./clubs.js','./swing.js','./yardage.js','./d300.js','./hazards.js','./golfguide.js','./resume.js','./runstats.js','./runner.js','./rundetail.js','./body.js','./cond.js'],
  safelist:[{pattern:/^k-(genie|goltore|run|gym|pilates|mob|putt|chip|off|event|prep)$/}],
  theme:{extend:{
    colors:{bg:"var(--bg)",surface:"var(--surface)",fg:"var(--fg)",muted:"var(--muted)",line:"var(--line)",accent:"var(--accent)","accent-soft":"var(--accent-soft)",accent2:"var(--accent2)","accent2-soft":"var(--accent2-soft)",pop:"var(--pop)","pop-soft":"var(--pop-soft)","pop-fill":"var(--pop-fill)",sand:"var(--sand)","sand-soft":"var(--sand-soft)",sky:"var(--sky)","sky-soft":"var(--sky-soft)",plum:"var(--plum)","plum-soft":"var(--plum-soft)",warn:"var(--warn)","warn-soft":"var(--warn-soft)",photo:"var(--photo)",field:"var(--field)"},
    fontFamily:{display:['var(--font-display)','"Hiragino Sans"','sans-serif'],body:['var(--font-body)','"Hiragino Sans"','"Yu Gothic"','sans-serif'],mono:['"IBM Plex Mono"','ui-monospace','Menlo','monospace']}
  }}
};
