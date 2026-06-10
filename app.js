// Circle of Fifths — pre-compiled from JSX so no in-browser compilation is needed
// React, ReactDOM, and Tone are loaded from CDN as globals in index.html

(function () {
  // Verify all three CDN libraries actually loaded before we try to use them
  var missing = [];
  if (typeof React === 'undefined') missing.push('React');
  if (typeof ReactDOM === 'undefined') missing.push('ReactDOM');
  if (typeof Tone === 'undefined') missing.push('Tone.js');
  if (missing.length) {
    document.getElementById('root').innerHTML =
      '<div class="error">Could not load: ' + missing.join(', ') + '</div>';
    return;
  }

  try {
    const {
      useState,
      useEffect,
      useRef
    } = React;
    // — Key data, walking around the circle starting at C —
    const keys = [{
      major: "C",
      minor: "Am",
      sig: "♮"
    }, {
      major: "G",
      minor: "Em",
      sig: "1♯"
    }, {
      major: "D",
      minor: "Bm",
      sig: "2♯"
    }, {
      major: "A",
      minor: "F♯m",
      sig: "3♯"
    }, {
      major: "E",
      minor: "C♯m",
      sig: "4♯"
    }, {
      major: "B",
      minor: "G♯m",
      sig: "5♯"
    }, {
      major: "F♯",
      minor: "D♯m",
      sig: "6♯"
    }, {
      major: "D♭",
      minor: "B♭m",
      sig: "5♭"
    }, {
      major: "A♭",
      minor: "Fm",
      sig: "4♭"
    }, {
      major: "E♭",
      minor: "Cm",
      sig: "3♭"
    }, {
      major: "B♭",
      minor: "Gm",
      sig: "2♭"
    }, {
      major: "F",
      minor: "Dm",
      sig: "1♭"
    }];
    
    // Diatonic chords (I ii iii IV V vi vii°) per major key
    const diatonicByMajor = {
      "C": ["C", "Dm", "Em", "F", "G", "Am", "B°"],
      "G": ["G", "Am", "Bm", "C", "D", "Em", "F♯°"],
      "D": ["D", "Em", "F♯m", "G", "A", "Bm", "C♯°"],
      "A": ["A", "Bm", "C♯m", "D", "E", "F♯m", "G♯°"],
      "E": ["E", "F♯m", "G♯m", "A", "B", "C♯m", "D♯°"],
      "B": ["B", "C♯m", "D♯m", "E", "F♯", "G♯m", "A♯°"],
      "F♯": ["F♯", "G♯m", "A♯m", "B", "C♯", "D♯m", "E♯°"],
      "D♭": ["D♭", "E♭m", "Fm", "G♭", "A♭", "B♭m", "C°"],
      "A♭": ["A♭", "B♭m", "Cm", "D♭", "E♭", "Fm", "G°"],
      "E♭": ["E♭", "Fm", "Gm", "A♭", "B♭", "Cm", "D°"],
      "B♭": ["B♭", "Cm", "Dm", "E♭", "F", "Gm", "A°"],
      "F": ["F", "Gm", "Am", "B♭", "C", "Dm", "E°"]
    };
    
    // Note name → semitones above C
    const NOTE_MAP = {
      "C": 0,
      "C♯": 1,
      "D♭": 1,
      "D": 2,
      "D♯": 3,
      "E♭": 3,
      "E": 4,
      "E♯": 5,
      "F♭": 4,
      "F": 5,
      "F♯": 6,
      "G♭": 6,
      "G": 7,
      "G♯": 8,
      "A♭": 8,
      "A": 9,
      "A♯": 10,
      "B♭": 10,
      "B": 11,
      "B♯": 0,
      "C♭": 11
    };
    
    // Parse a chord symbol like "F♯m" or "B°" into root + quality
    const parseChord = chord => {
      let root = chord[0];
      let i = 1;
      if (chord[i] === "♯" || chord[i] === "♭") {
        root += chord[i];
        i++;
      }
      const rest = chord.slice(i);
      const quality = rest === "m" ? "min" : rest === "°" ? "dim" : "maj";
      return {
        root,
        quality
      };
    };
    
    // Build the three triad notes (with octave) for Tone.js playback
    const buildChordNotes = (chord, baseOctave = 4) => {
      const {
        root,
        quality
      } = parseChord(chord);
      const rootMidi = NOTE_MAP[root];
      if (rootMidi === undefined) return [];
      const intervals = quality === "maj" ? [0, 4, 7] : quality === "min" ? [0, 3, 7] : [0, 3, 6];
      const toneNames = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"];
      return intervals.map(iv => {
        const m = rootMidi + iv;
        const oct = baseOctave + Math.floor(m / 12);
        return `${toneNames[m % 12]}${oct}`;
      });
    };
    
    // Convert polar (angle, radius) into (x, y) for SVG, treating 0° as straight up
    const polar = (cx, cy, r, deg) => {
      const a = (deg - 90) * (Math.PI / 180);
      return {
        x: cx + r * Math.cos(a),
        y: cy + r * Math.sin(a)
      };
    };
    
    // Build a donut-slice SVG path between two radii and two angles
    const arcPath = (cx, cy, rO, rI, a1, a2) => {
      const p1 = polar(cx, cy, rO, a1);
      const p2 = polar(cx, cy, rO, a2);
      const p3 = polar(cx, cy, rI, a2);
      const p4 = polar(cx, cy, rI, a1);
      const large = a2 - a1 > 180 ? 1 : 0;
      return `M ${p1.x} ${p1.y} A ${rO} ${rO} 0 ${large} 1 ${p2.x} ${p2.y} L ${p3.x} ${p3.y} A ${rI} ${rI} 0 ${large} 0 ${p4.x} ${p4.y} Z`;
    };
    function CircleOfFifths() {
      const [selection, setSelection] = useState({
        type: "major",
        i: 0
      });
      const [playing, setPlaying] = useState(null);
      const synthRef = useRef(null);
      const started = useRef(false);
    
      // Set up synth + a light reverb once, dispose on unmount
      useEffect(() => {
        const reverb = new Tone.Reverb({
          decay: 1.8,
          wet: 0.18
        }).toDestination();
        const synth = new Tone.PolySynth(Tone.Synth, {
          oscillator: {
            type: "triangle"
          },
          envelope: {
            attack: 0.04,
            decay: 0.6,
            sustain: 0.35,
            release: 1.4
          }
        }).connect(reverb);
        synth.volume.value = -10;
        synthRef.current = synth;
        return () => {
          synth.dispose();
          reverb.dispose();
        };
      }, []);
    
      // Tone.js needs a user gesture before audio can start — gate it through this
      const ensureAudio = async () => {
        if (!started.current) {
          await Tone.start();
          started.current = true;
        }
      };
      const playChord = async chord => {
        await ensureAudio();
        const notes = buildChordNotes(chord);
        if (!notes.length) return;
        synthRef.current.triggerAttackRelease(notes, "2n");
        setPlaying(chord);
        setTimeout(() => setPlaying(p => p === chord ? null : p), 700);
      };
    
      // Play a sequence of scale degrees as a progression, scheduled on Tone's clock
      const playProgression = async degrees => {
        await ensureAudio();
        const chords = getDiatonic();
        const now = Tone.now();
        degrees.forEach((d, idx) => {
          const notes = buildChordNotes(chords[d - 1]);
          synthRef.current.triggerAttackRelease(notes, "2n", now + idx * 0.65);
        });
      };
      const handleSegment = (type, i) => {
        setSelection({
          type,
          i
        });
        playChord(type === "major" ? keys[i].major : keys[i].minor);
      };
    
      // For minor selection, rotate the major's diatonic so the relative minor becomes i
      const getDiatonic = () => {
        const maj = diatonicByMajor[keys[selection.i].major];
        return selection.type === "major" ? maj : [...maj.slice(5), ...maj.slice(0, 5)];
      };
      const romans = selection.type === "major" ? ["I", "ii", "iii", "IV", "V", "vi", "vii°"] : ["i", "ii°", "III", "iv", "v", "VI", "VII"];
      const progLabels = selection.type === "major" ? {
        a: "I — V — vi — IV",
        b: "ii — V — I"
      } : {
        a: "i — v — VI — iv",
        b: "ii° — v — i"
      };
    
      // — SVG layout constants —
      const CX = 200,
        CY = 200;
      const R_MAJ_OUT = 188,
        R_MAJ_IN = 138;
      const R_MIN_OUT = 134,
        R_MIN_IN = 88;
      const R_CENTER = 84;
      const SEG = 30; // 360° / 12 keys
      const segAt = i => ({
        start: i * SEG - SEG / 2,
        end: i * SEG + SEG / 2
      });
    
      // Relationship helpers used for highlighting
      const isSelected = (type, i) => selection.type === type && selection.i === i;
      const isRelative = (type, i) => i === selection.i && type !== selection.type;
      const isAdjacent = (type, i) => {
        if (type !== selection.type) return false;
        const d = Math.min((i - selection.i + 12) % 12, (selection.i - i + 12) % 12);
        return d === 1;
      };
    
      // Segment fill picks the right surface color based on the relationship to the selection
      const segFill = (type, i) => {
        if (isSelected(type, i)) return "#c89559";
        if (isRelative(type, i)) return "#3a2f22";
        if (isAdjacent(type, i)) return "#2a2620";
        return type === "major" ? "#252b36" : "#1d222c";
      };
      // Text on each segment — brighter than the v1 palette so labels read at a glance
      const segText = (type, i) => {
        if (isSelected(type, i)) return "#0f1419";
        if (isRelative(type, i)) return "#e8c896";
        return type === "major" ? "#f0ece1" : "#c8c4b9";
      };
      const sel = keys[selection.i];
      const selectedName = selection.type === "major" ? sel.major : sel.minor;
      const diatonic = getDiatonic();
      const serif = '"Iowan Old Style", "Palatino Linotype", Palatino, "URW Palladio L", Georgia, serif';
      const mono = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';
    
      // Shared palette — three clear elevation layers so text always reads against its surface
      const C = {
        pageBg: "#0a0e13",
        cardBg: "#1c2230",
        // visibly lifted from pageBg
        chipBg: "#2a3140",
        // visibly lifted from cardBg
        chipBgActive: "#4a3a26",
        border: "#3a4250",
        borderStrong: "#525a68",
        accent: "#e0b27a",
        accentDim: "#b88347",
        textPrimary: "#f0ece1",
        textSecondary: "#c8c4b9",
        textMuted: "#9a9588"
      };
      return /*#__PURE__*/React.createElement("div", {
        className: "min-h-screen",
        style: {
          background: C.pageBg,
          color: C.textPrimary,
          fontFamily: serif
        }
      }, /*#__PURE__*/React.createElement("div", {
        className: "max-w-md mx-auto px-4 py-6 pb-16"
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-center mb-5"
      }, /*#__PURE__*/React.createElement("p", {
        className: "text-[10px] uppercase mb-2",
        style: {
          fontFamily: mono,
          letterSpacing: "0.4em",
          color: C.textSecondary
        }
      }, "Tonal Atlas"), /*#__PURE__*/React.createElement("h1", {
        className: "text-3xl italic tracking-tight",
        style: {
          color: C.textPrimary
        }
      }, "Circle of Fifths"), /*#__PURE__*/React.createElement("div", {
        className: "h-px w-10 mx-auto mt-3",
        style: {
          background: C.accent,
          opacity: 0.7
        }
      })), /*#__PURE__*/React.createElement("svg", {
        viewBox: "0 0 400 400",
        className: "w-full aspect-square select-none"
      }, /*#__PURE__*/React.createElement("defs", null, /*#__PURE__*/React.createElement("radialGradient", {
        id: "centerGrad",
        cx: "50%",
        cy: "50%",
        r: "50%"
      }, /*#__PURE__*/React.createElement("stop", {
        offset: "0%",
        stopColor: "#2a3140"
      }), /*#__PURE__*/React.createElement("stop", {
        offset: "100%",
        stopColor: "#0f1419"
      })), /*#__PURE__*/React.createElement("radialGradient", {
        id: "selGrad",
        cx: "50%",
        cy: "50%",
        r: "50%"
      }, /*#__PURE__*/React.createElement("stop", {
        offset: "0%",
        stopColor: "#e8be86"
      }), /*#__PURE__*/React.createElement("stop", {
        offset: "100%",
        stopColor: "#b88347"
      }))), /*#__PURE__*/React.createElement("circle", {
        cx: CX,
        cy: CY,
        r: R_MAJ_OUT + 6,
        fill: "none",
        stroke: "#2a3140",
        strokeWidth: "0.5"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: CX,
        cy: CY,
        r: R_MAJ_OUT + 2,
        fill: "none",
        stroke: "#3a4250",
        strokeWidth: "1"
      }), keys.map((k, i) => {
        const {
          start,
          end
        } = segAt(i);
        const mid = i * SEG;
        const tp = polar(CX, CY, (R_MAJ_OUT + R_MAJ_IN) / 2, mid);
        const isSel = isSelected("major", i);
        return /*#__PURE__*/React.createElement("g", {
          key: `maj-${i}`,
          onClick: () => handleSegment("major", i),
          style: {
            cursor: "pointer"
          }
        }, /*#__PURE__*/React.createElement("path", {
          d: arcPath(CX, CY, R_MAJ_OUT, R_MAJ_IN, start, end),
          fill: isSel ? "url(#selGrad)" : segFill("major", i),
          stroke: "#3a4250",
          strokeWidth: "0.6",
          style: {
            transition: "fill 220ms ease"
          }
        }), /*#__PURE__*/React.createElement("text", {
          x: tp.x,
          y: tp.y,
          textAnchor: "middle",
          dominantBaseline: "central",
          fill: segText("major", i),
          fontSize: "22",
          fontWeight: "500",
          style: {
            fontFamily: serif,
            pointerEvents: "none",
            transition: "fill 220ms ease"
          }
        }, k.major));
      }), keys.map((k, i) => {
        const {
          start,
          end
        } = segAt(i);
        const mid = i * SEG;
        const tp = polar(CX, CY, (R_MIN_OUT + R_MIN_IN) / 2, mid);
        const isSel = isSelected("minor", i);
        return /*#__PURE__*/React.createElement("g", {
          key: `min-${i}`,
          onClick: () => handleSegment("minor", i),
          style: {
            cursor: "pointer"
          }
        }, /*#__PURE__*/React.createElement("path", {
          d: arcPath(CX, CY, R_MIN_OUT, R_MIN_IN, start, end),
          fill: isSel ? "url(#selGrad)" : segFill("minor", i),
          stroke: "#3a4250",
          strokeWidth: "0.6",
          style: {
            transition: "fill 220ms ease"
          }
        }), /*#__PURE__*/React.createElement("text", {
          x: tp.x,
          y: tp.y,
          textAnchor: "middle",
          dominantBaseline: "central",
          fill: segText("minor", i),
          fontSize: "15",
          fontStyle: "italic",
          style: {
            fontFamily: serif,
            pointerEvents: "none",
            transition: "fill 220ms ease"
          }
        }, k.minor));
      }), /*#__PURE__*/React.createElement("circle", {
        cx: CX,
        cy: CY,
        r: R_CENTER,
        fill: "url(#centerGrad)",
        stroke: "#3a4250",
        strokeWidth: "1"
      }), /*#__PURE__*/React.createElement("circle", {
        cx: CX,
        cy: CY,
        r: R_CENTER - 6,
        fill: "none",
        stroke: "#2a3140",
        strokeWidth: "0.5"
      }), /*#__PURE__*/React.createElement("text", {
        x: CX,
        y: CY - 22,
        textAnchor: "middle",
        fill: C.textSecondary,
        fontSize: "10",
        style: {
          fontFamily: mono,
          letterSpacing: "0.25em"
        }
      }, selection.type === "major" ? "MAJOR" : "MINOR"), /*#__PURE__*/React.createElement("text", {
        x: CX,
        y: CY + 8,
        textAnchor: "middle",
        fill: C.textPrimary,
        fontSize: "40",
        fontStyle: "italic",
        style: {
          fontFamily: serif
        }
      }, selectedName), /*#__PURE__*/React.createElement("text", {
        x: CX,
        y: CY + 38,
        textAnchor: "middle",
        fill: C.accent,
        fontSize: "12",
        style: {
          fontFamily: mono,
          letterSpacing: "0.18em"
        }
      }, sel.sig)), /*#__PURE__*/React.createElement("p", {
        className: "text-center text-[11px] mt-2 mb-4",
        style: {
          fontFamily: mono,
          letterSpacing: "0.1em",
          color: C.textMuted
        }
      }, "tap any key \xB7 outer = major \xB7 inner = minor"), /*#__PURE__*/React.createElement("div", {
        className: "rounded-md p-4",
        style: {
          background: C.cardBg,
          border: `1px solid ${C.border}`
        }
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-baseline justify-between mb-3"
      }, /*#__PURE__*/React.createElement("p", {
        className: "text-[10px] uppercase",
        style: {
          fontFamily: mono,
          letterSpacing: "0.28em",
          color: C.textSecondary
        }
      }, "Diatonic Chords"), /*#__PURE__*/React.createElement("p", {
        className: "text-[11px] italic",
        style: {
          color: C.textMuted
        }
      }, "in ", selectedName)), /*#__PURE__*/React.createElement("div", {
        className: "grid grid-cols-7 gap-1.5"
      }, diatonic.map((chord, idx) => {
        const isPlaying = playing === chord;
        return /*#__PURE__*/React.createElement("button", {
          key: idx,
          onClick: () => playChord(chord),
          className: "flex flex-col items-center py-2 px-0.5 rounded transition-all active:scale-95",
          style: {
            border: `1px solid ${isPlaying ? C.accent : C.borderStrong}`,
            background: isPlaying ? C.chipBgActive : C.chipBg
          }
        }, /*#__PURE__*/React.createElement("span", {
          className: "text-[10px]",
          style: {
            fontFamily: mono,
            color: C.textSecondary
          }
        }, romans[idx]), /*#__PURE__*/React.createElement("span", {
          className: "text-[13px] mt-0.5 leading-none",
          style: {
            color: C.textPrimary
          }
        }, chord));
      }))), /*#__PURE__*/React.createElement("div", {
        className: "mt-3 grid grid-cols-2 gap-2"
      }, /*#__PURE__*/React.createElement("button", {
        onClick: () => playProgression([1, 5, 6, 4]),
        className: "py-3 px-3 rounded-md transition-colors active:scale-[0.98] text-left",
        style: {
          background: C.cardBg,
          border: `1px solid ${C.border}`
        }
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-[10px] uppercase mb-1",
        style: {
          fontFamily: mono,
          letterSpacing: "0.22em",
          color: C.accent
        }
      }, "Pop"), /*#__PURE__*/React.createElement("div", {
        className: "text-[14px] italic",
        style: {
          color: C.textPrimary
        }
      }, progLabels.a)), /*#__PURE__*/React.createElement("button", {
        onClick: () => playProgression([2, 5, 1]),
        className: "py-3 px-3 rounded-md transition-colors active:scale-[0.98] text-left",
        style: {
          background: C.cardBg,
          border: `1px solid ${C.border}`
        }
      }, /*#__PURE__*/React.createElement("div", {
        className: "text-[10px] uppercase mb-1",
        style: {
          fontFamily: mono,
          letterSpacing: "0.22em",
          color: C.accent
        }
      }, "Jazz"), /*#__PURE__*/React.createElement("div", {
        className: "text-[14px] italic",
        style: {
          color: C.textPrimary
        }
      }, progLabels.b))), /*#__PURE__*/React.createElement("div", {
        className: "mt-6 flex flex-col items-center gap-2 text-[11px]",
        style: {
          fontFamily: mono,
          letterSpacing: "0.08em",
          color: C.textSecondary
        }
      }, /*#__PURE__*/React.createElement("div", {
        className: "flex items-center gap-4 flex-wrap justify-center"
      }, /*#__PURE__*/React.createElement("span", {
        className: "flex items-center gap-1.5"
      }, /*#__PURE__*/React.createElement("span", {
        className: "inline-block w-2.5 h-2.5 rounded-sm",
        style: {
          background: C.accent
        }
      }), "selected"), /*#__PURE__*/React.createElement("span", {
        className: "flex items-center gap-1.5"
      }, /*#__PURE__*/React.createElement("span", {
        className: "inline-block w-2.5 h-2.5 rounded-sm",
        style: {
          background: "#3a2f22"
        }
      }), "relative"), /*#__PURE__*/React.createElement("span", {
        className: "flex items-center gap-1.5"
      }, /*#__PURE__*/React.createElement("span", {
        className: "inline-block w-2.5 h-2.5 rounded-sm",
        style: {
          background: "#2a2620"
        }
      }), "IV / V")), /*#__PURE__*/React.createElement("p", {
        className: "italic",
        style: {
          color: C.textMuted
        }
      }, "neighbors share 6 of 7 notes"))));
    }
    const root = ReactDOM.createRoot(document.getElementById("root"));
    root.render(React.createElement(CircleOfFifths));  } catch (err) {
    document.getElementById('root').innerHTML =
      '<div class="error">Startup error: ' + (err.message || err) + '</div>';
    console.error(err);
  }
})();
