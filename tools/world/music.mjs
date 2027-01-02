// La música del juego, en partituras que se pueden leer y cambiar.
//   node tools/world/music.mjs            genera todas las piezas (WAV en assets/world/audio y MIDI en game/music)
//   node tools/world/music.mjs dusk       solo una
//
// Cómo se escribe: cada parte es un instrumento y una línea de notas separadas por espacios.
//   A4/2     La de la cuarta octava, dos tiempos       A4       un tiempo
//   Bb3/.5   Si bemol, medio tiempo                    -/2      silencio de dos tiempos
//   A3+C4/2  dos notas a la vez                        A4!/1    más fuerte      A4?/1  más suave
//   |        separa compases: solo ayuda a leer; se comprueba que cada uno sume lo que debe
// «x2» delante de un trozo entre paréntesis lo repite: x2( A3 C4 E4 C4 )
import { writeFileSync, mkdirSync } from 'node:fs'; import { resolve } from 'node:path'; import { rng } from './lib.mjs'; import { SR, TAU, buf, LP, BP, reverb, save, seamless, piano, N } from './synth.mjs';

// ---------------------------------------------------------------- Partituras
// El motivo La–Mi–Do–Sol son las cuatro campanas de la calle: aparece, entero o roto, en casi todas las piezas.
const SCORES = {
  // Menú, viaje en tren y segunda mitad del puente. El tema de Mio.
  theme: { bpm: 62, beats: 4, wet: 0.34, peak: 0.62, parts: [
    { inst: 'piano', gain: 0.115, sustain: 1.7, notes: `
      A2 E3/.5 B3/.5 C4/.5 E4/.5 C4/.5 B3/.5 | F2 C3/.5 G3/.5 A3/.5 C4/.5 A3/.5 G3/.5 | A2 E3/.5 B3/.5 C4/.5 E4/.5 C4/.5 B3/.5 | F2 C3/.5 G3/.5 A3/.5 C4/.5 A3/.5 G3/.5 |
      C3 G3/.5 D4/.5 E4/.5 G4/.5 E4/.5 D4/.5 | G2 D3/.5 A3/.5 B3/.5 D4/.5 B3/.5 A3/.5 | A2 E3/.5 B3/.5 C4/.5 E4/.5 C4/.5 B3/.5 | F2 C3/.5 G3/.5 A3/.5 C4/.5 A3/.5 G3/.5 |
      D2 A2/.5 F3/.5 A3/.5 C4/.5 A3/.5 F3/.5 | G2 D3/.5 A3/.5 B3/.5 D4/.5 B3/.5 A3/.5 | F2 C3/.5 G3/.5 A3/.5 C4/.5 A3/.5 G3/.5 | G2 D3/.5 A3/.5 B3/.5 D4/.5 B3/.5 A3/.5 |
      E2 B2/.5 G3/.5 B3/.5 D4/.5 B3/.5 G3/.5 | A2 E3/.5 B3/.5 C4/.5 E4/.5 C4/.5 B3/.5 | F2 C3/.5 G3/.5 A3/.5 C4/.5 A3/.5 G3/.5 | E2 C3/.5 G3/.5 C4/.5 E4/.5 C4/.5 G3/.5 |
      D2 A2/.5 F3/.5 A3/.5 C4/.5 A3/.5 F3/.5 | G2 D3/.5 A3/.5 B3/.5 D4/.5 B3/.5 A3/.5 | A2/2 C4/2? | F2/2 A3/2? | C3/2 E4/2? | G2/2 B3/2? | F2/2 A3/2? | A2+E3/4?` },
    { inst: 'piano', gain: 0.30, sustain: 1.35, notes: `
      -/4 | -/4 | A4! E4 C5! G4 | A4/3.5 G4/.5? | E4 G4 C5 D5 | B4/3 G4? | A4 E4? E5! D5 | C5/2 A4? G4? | F4? A4 C5/1.5 B4/.5? | G4/4? |
      F5!/1.5 E5/.5 C5/2 | D5/1.5 E5/.5 G5!/2 | E5/2 B4 D5 | C5/3 A4? | A5!/1.5 G5 E5/1.5 | G5/2 E5 C5 | D5 C5 A4? F4? | G4/4? | A5? E5? C6? G5? | A5/4? | E5/2? G5/2? | D5/4? | C5/2? A4/2? | A4/4?` },
  ] },
  // Arrozales a mediodía: caminar sin prisa. Cuerda pulsada, flauta y un bajo que apenas pesa.
  fields: { bpm: 92, beats: 4, wet: 0.24, peak: 0.42, parts: [
    { inst: 'koto', gain: 0.20, notes: `
      x2( C4/.5 G4/.5 C5/.5 D5/.5 E5/.5 D5/.5 C5/.5 G4/.5 ) | x2( A3/.5 E4/.5 A4/.5 C5/.5 D5/.5 C5/.5 A4/.5 E4/.5 ) | F3/.5 C4/.5 A4/.5 C5/.5 D5/.5 C5/.5 A4/.5 C4/.5 | G3/.5 D4/.5 G4/.5 A4/.5 D5/.5 A4/.5 G4/.5 D4/.5 | C4/.5 G4/.5 C5/.5 E5/.5 G5/.5 E5/.5 C5/.5 G4/.5 | G3/.5 D4/.5 G4/.5 B4/.5 D5/.5 B4/.5 G4 |
      F3/.5 C4/.5 A4/.5 C5/.5 E5/.5 C5/.5 A4/.5 C4/.5 | F3/.5 C4/.5 G4/.5 A4/.5 C5/.5 A4/.5 G4/.5 C4/.5 | C4/.5 G4/.5 C5/.5 D5/.5 E5/.5 D5/.5 C5/.5 G4/.5 | A3/.5 E4/.5 A4/.5 C5/.5 E5/.5 C5/.5 A4/.5 E4/.5 | D3/.5 A3/.5 F4/.5 A4/.5 C5/.5 A4/.5 F4/.5 A3/.5 | G3/.5 D4/.5 F4/.5 A4/.5 B4/.5 A4/.5 G4/.5 D4/.5 | C4/.5 G4/.5 C5/.5 D5/.5 E5/.5 G5/.5 E5/.5 D5/.5 | C5/2? -/2` },
    { inst: 'flute', gain: 0.105, notes: `
      -/4 | -/4 | -/2 E5? G5? | A5/3 G5/.5 E5/.5 | F5/1.5 E5/.5 C5/2 | D5/2 E5/.5 D5/.5 B4 | C5/3 -/1 | -/4 | A5/1.5 G5/.5 E5/2 | F5 E5 C5/2 | G5/2 E5/.5 D5/.5 C5 | A4/3 -/1 | F5/1.5 E5/.5 D5 C5 | D5/3 E5/.5? D5/.5? | C5/4 | -/4` },
    { inst: 'bass', gain: 0.17, notes: `x2( C3/3 G2 ) | x2( A2/3 E3 ) | F2/3 C3 | G2/3 D3 | C3/3 G2 | G2/2 B2/2 | F2/3 C3 | F2/2 A2/2 | C3/3 G2 | A2/3 E3 | D3/3 A2 | G2/3 B2 | C3/3 G2 | C3/4` },
  ] },
  // Puerto, escalera y calle al anochecer. Vals de caja de música que a ratos se olvida de una nota.
  dusk: { bpm: 74, beats: 3, wet: 0.42, peak: 0.44, parts: [
    { inst: 'musicbox', gain: 0.20, notes: `
      A5/2 E5 | C6/2 G5 | A5/3 | -/3 | A5/2 E5 | D6 C6 G5 | E5/3 | -/3 | F5/2 A5 | C6/2 B5 | G5/2 D5 | E5/3 | F5 A5 C6 | E6!/2 D6 | C6/2 A5? | -/3 |
      A5/2 E5 | C6/2 -/1 | A5/3? | -/3 | F5/2 A5 | Bb5/2 A5? | E5/3? | -/3` },
    { inst: 'strings', gain: 0.075, notes: `
      A3+C4+E4/3 | A3+C4+E4/3 | F3+A3+C4/3 | F3+A3+C4/3 | C3+G3+E4/3 | C3+G3+E4/3 | A3+C4+E4/3 | A3+C4+E4/3 | D3+A3+F4/3 | D3+A3+F4/3 | G3+B3+D4/3 | C3+G3+E4/3 | F3+A3+C4/3 | F3+A3+D4/3 | A3+C4+E4/3 | A3+C4+E4/3 |
      A3+C4+E4/3 | A3+C4+E4/3 | F3+A3+C4/3 | F3+A3+C4/3 | D3+A3+F4/3 | D3+Bb3+F4/3 | A2+E3+C4/3 | A2+E3+B3/3` },
    { inst: 'piano', gain: 0.10, sustain: 1.4, notes: `
      A2 E4? E4? | A2 E4? E4? | F2 C4? C4? | F2 C4? C4? | C3 G4? G4? | C3 G4? G4? | A2 E4? E4? | A2 E4? -/1 | D3 A4? A4? | D3 A4? A4? | G2 D4? D4? | C3 G4? G4? | F2 C4? C4? | F2 D4? D4? | A2 E4? E4? | A2 -/2 |
      A2 E4? E4? | A2 -/2 | F2 C4? C4? | F2 -/2 | D3 A4? A4? | D3 Bb3? -/1 | A2/3 | -/3` },
  ] },
  // Casa de Mio. Casi nada: tres notas y el hueco que dejan.
  house: { bpm: 52, beats: 4, wet: 0.46, peak: 0.34, parts: [
    { inst: 'piano', gain: 0.24, sustain: 2.2, notes: `A4? E4?/3 | -/4 | C5?/2 G4?/2 | -/4 | A3+E4/4? | -/2 F4?/2 | E4/4? | -/4 | A4? E4? -/2 | C5/3? B4? | G#4/4? | -/4` },
    { inst: 'strings', gain: 0.045, notes: `A2+E3/4 | A2+E3/4 | F2+C3/4 | F2+C3/4 | D3+A3/4 | D3+A3/4 | A2+E3/4 | A2+E3/4 | F2+C3/4 | D3+F3/4 | E3+G#3/4 | E3+B3/4` },
    { inst: 'musicbox', gain: 0.05, notes: `-/4 | -/4 | -/4 | -/3 A5? | -/4 | -/4 | -/4 | -/2 E5?/2 | -/4 | -/4 | -/4 | -/1 C6?/3` },
  ] },
  // Laberinto, bajada y túnel. Tres capas que suenan a la vez y se abren según lo cerca que esté el Revisor.
  hunt_low: { bpm: 84, beats: 4, wet: 0.40, peak: 0.44, parts: [
    { inst: 'drone', gain: 0.40, notes: `x4( A1/16 )` },
    { inst: 'taiko', gain: 0.22, notes: `x8( A1? -/3 | A1? -/1.5 A1?/.5 -/1 )` },
    { inst: 'strings', gain: 0.045, notes: `x2( A2+E3/8 | A2+F3/8 | A2+E3/8 | Bb2+F3/8 )`, loose: true },
    { inst: 'musicbox', gain: 0.045, notes: `-/12 A5?/2 E5?/2 | -/16 | -/12 C6?/4 | -/16`, loose: true },
  ] },
  hunt_mid: { bpm: 84, beats: 4, wet: 0.30, peak: 0.46, parts: [
    { inst: 'cello', gain: 0.20, notes: `x4( A2/.5 A2/.5 -/.5 A2/.5 Bb2/.5 A2/.5 -/1 | A2/.5 A2/.5 -/.5 A2/.5 Eb3!/.5 D3/.5 -/1 | A2/.5 A2/.5 -/.5 A2/.5 Bb2/.5 A2/.5 -/1 | F2/.5 F2/.5 -/.5 F2/.5 E2!/1 -/1 )` },
    { inst: 'click', gain: 0.30, notes: `x8( -/3.5 A5!/.25 A5/.25 | -/1.5 A5?/.25 A5?/.25 -/2 )` },
    { inst: 'tremolo', gain: 0.075, notes: `x2( E4+F4/8 | E4+Bb4/8 | Eb4+F4/8 | D4+G#4/8 )`, loose: true },
  ] },
  hunt_high: { bpm: 84, beats: 4, wet: 0.24, peak: 0.60, parts: [
    { inst: 'taiko', gain: 0.62, notes: `x8( A1!/.75 A1/.25 A1/.5 A2/.5 A1!/.75 A1/.25 A2/.25 A2/.25 A2/.5 | A1!/.75 A1/.25 A1/.5 A2/.5 A1!/.5 A1/.25 A1/.25 A2!/.25 A2/.25 A2/.25 A2/.25 )` },
    { inst: 'brass', gain: 0.20, notes: `x4( A2+Eb3!/1.5 -/2.5 | -/2 A2+Bb2!/1 -/1 | A2+Eb3!/1.5 -/.5 G#2+D3!/1.5 -/.5 | F2+B2+E3!/3 -/1 )` },
    { inst: 'tremolo', gain: 0.085, notes: `x4( E5/.25 F5/.25 E5/.25 F5/.25 E5/.25 F5/.25 E5/.25 F5/.25 E5/.25 F5/.25 E5/.25 F5/.25 G#5!/.25 F5/.25 E5/.25 Eb5/.25 | x4( D5/.25 Eb5/.25 D5/.25 Eb5/.25 ) | x4( E5/.25 F5/.25 E5/.25 F5/.25 ) | x4( B5/.25 Bb5/.25 A5/.25 G#5/.25 ) )`, loose: true },
  ] },
  // Santuario. El único sitio donde él no entra: flauta de bambú en escala antigua y una campana grave.
  shrine: { bpm: 56, beats: 4, wet: 0.55, peak: 0.42, parts: [
    { inst: 'flute', gain: 0.17, notes: `-/4 | E5/3 F5? | E5/4 | -/4 | Bb4/2 A4/2 | -/1 D5/3 | E5/2 D5 Bb4 | A4/4 | -/4 | A5/3? F5? | E5/4? | -/4` },
    { inst: 'bell', gain: 0.26, notes: `A2/16 | E3?/16 | A2/16`, loose: true },
    { inst: 'strings', gain: 0.055, notes: `A2+E3/8 | A2+E3/8 | F2+C3/8 | D3+A3/8 | Bb2+F3/8 | A2+E3/8`, loose: true },
    { inst: 'koto', gain: 0.10, notes: `-/4 | -/4 | -/2 A4?/.5 Bb4?/.5 D5? | -/4 | -/4 | -/4 | -/4 | -/2 E4?/.5 F4?/.5 A4? | -/4 | -/4 | -/4 | -/4` },
  ] },
  // Estación del mar. El tema, a medio recordar, sobre un colchón que sube y baja como la marea.
  sea: { bpm: 54, beats: 4, wet: 0.52, peak: 0.42, parts: [
    { inst: 'strings', gain: 0.10, notes: `F3+A3+E4/8 | C3+G3+E4/8 | G3+B3+D4/8 | A2+E3+C4/8 | F3+A3+C4/8 | C3+G3+D4/8`, loose: true },
    { inst: 'piano', gain: 0.22, sustain: 2.0, notes: `A4? E4? C5?/2 | -/4 | G4? E4?/3 | -/4 | B4?/2 D5?/2 | -/4 | C5? A4? E4?/2 | -/4 | A4? E4? C5? G4? | A4/4? | G4?/2 E4?/2 | D4/4?` },
    { inst: 'musicbox', gain: 0.045, notes: `-/4 | -/2 A5?/2 | -/4 | -/2 E6?/2 | -/4 | -/2 G5?/2 | -/4 | -/2 C6?/2 | -/4 | -/4 | -/4 | -/4` },
  ] },
  // La noche de la cosecha. Una nana a la que le faltan casi todas las notas, sobre un bordón que apenas se oye.
  harvest: { bpm: 50, beats: 4, wet: 0.60, peak: 0.36, parts: [
    { inst: 'cello', gain: 0.085, notes: `A2?/16 | Bb2?/8 A2?/8 | A2?/16 | -/16`, loose: true },
    { inst: 'koto', gain: 0.13, notes: `-/4 | A4? Bb4? E4?/2 | -/4 | -/4 | A4? Bb4? D5? Bb4? | A4/4? | -/4 | -/4 | -/2 E5?/2 | D5? Bb4? A4?/2 | -/4 | F4? E4?/3 | -/4 | -/4 | -/4 | -/4` },
    { inst: 'musicbox', gain: 0.040, notes: `-/4 | -/4 | -/4 | -/3 E6? | -/4 | -/4 | -/2 Eb6?/2 | -/4 | -/4 | -/4 | -/4 | -/4 | A5? E5?/3 | -/4 | -/4 | -/4` },
    { inst: 'bell', gain: 0.10, notes: `-/16 | -/16 | A1?/16 | -/16`, loose: true },
  ] },
  // Finales. «give»: amanece y hay dos personas. «board»: el tren se va contigo dentro. «ask»: él también se baja.
  end_give: { bpm: 66, beats: 4, wet: 0.42, peak: 0.62, once: true, parts: [
    { inst: 'piano', gain: 0.13, sustain: 1.7, notes: `C3 G3/.5 C4/.5 E4/.5 G4/.5 E4/.5 C4/.5 | G2 D3/.5 G3/.5 B3/.5 D4/.5 B3/.5 G3/.5 | A2 E3/.5 A3/.5 C4/.5 E4/.5 C4/.5 A3/.5 | F2 C3/.5 F3/.5 A3/.5 C4/.5 A3/.5 F3/.5 | C3 G3/.5 C4/.5 E4/.5 G4/.5 E4/.5 C4/.5 | E2 B2/.5 E3/.5 G3/.5 B3/.5 G3/.5 E3/.5 | F2 C3/.5 F3/.5 A3/.5 C4/.5 A3/.5 F3/.5 | G2 D3/.5 G3/.5 B3/.5 D4/.5 B3/.5 G3/.5 | A2 E3/.5 A3/.5 C4/.5 E4/.5 C4/.5 A3/.5 | F2 C3/.5 F3/.5 A3/.5 C4/.5 A3/.5 F3/.5 | C3 G3/.5 C4/.5 E4/.5 G4/.5 E4/.5 C4/.5 | G2 D3/.5 G3/.5 B3/.5 D4/.5 B3/.5 G3/.5 | F2 C3/.5 F3/.5 A3/.5 C4/.5 A3/.5 F3/.5 | G2 D3/.5 G3/.5 B3/.5 D4/.5 B3/.5 G3/.5 | C3+G3/4 | C3+G3+E4/4` },
    { inst: 'piano', gain: 0.30, sustain: 1.4, notes: `-/4 | -/4 | A4! E4 C5! G4 | A4/4 | G4 E4 C5 E5 | D5/2 B4/2 | A4 C5 F5/2 | D5/4 | E5!/1.5 D5/.5 C5 A4 | F5!/1.5 E5/.5 C5/2 | E5 G5!/3 | D5/3 E5 | A5!/2 G5 E5 | D5/2 B4 D5 | C5/4 | C5+E5+G5/4?` },
    { inst: 'strings', gain: 0.085, notes: `-/4 | -/4 | -/4 | -/4 | C4+E4+G4/4 | B3+E4+G4/4 | A3+C4+F4/4 | B3+D4+G4/4 | A3+C4+E4/4 | A3+C4+F4/4 | G3+C4+E4/4 | G3+B3+D4/4 | A3+C4+F4/4 | G3+B3+D4/4 | G3+C4+E4/4 | G3+C4+E4/4` },
    { inst: 'musicbox', gain: 0.07, notes: `-/4 | -/4 | -/4 | -/4 | -/4 | -/4 | -/4 | -/4 | A5? E5? C6? G5? | A5/4? | -/4 | -/4 | -/4 | -/4 | E6?/2 G6?/2 | C6/4?` },
  ] },
  end_board: { bpm: 66, beats: 4, wet: 0.42, peak: 0.55, once: true, parts: [
    { inst: 'brush', gain: 0.10, notes: `x14( A3/.5 A3?/.25 A3?/.25 -/1 A3/.5 A3?/.25 A3?/.25 -/1 ) | -/4 | -/4` },
    { inst: 'piano', gain: 0.13, sustain: 1.7, notes: `x2( A2 E3/.5 A3/.5 C4/.5 E4/.5 C4/.5 A3/.5 | F2 C3/.5 F3/.5 A3/.5 C4/.5 A3/.5 F3/.5 | C3 G3/.5 C4/.5 E4/.5 G4/.5 E4/.5 C4/.5 | G2 D3/.5 G3/.5 B3/.5 D4/.5 B3/.5 G3/.5 | D2 A2/.5 D3/.5 F3/.5 A3/.5 F3/.5 D3/.5 | A2 E3/.5 A3/.5 C4/.5 E4/.5 C4/.5 A3/.5 | E2 B2/.5 E3/.5 G3/.5 B3/.5 G3/.5 E3/.5 ) | F2+C3/4? | A2+E3/4?` },
    { inst: 'piano', gain: 0.28, sustain: 1.4, notes: `-/4 | -/4 | A4! E4 C5! G4 | B4/3 A4? | F4 A4 D5/2 | C5/2 A4? E4? | G4/4 | A5!/2 E5/2 | C6!/2 G5/2 | E5/3 D5 | D5/2 B4/2 | A4 D5 F5/2 | E5/3 C5? | B4/4? | A4/4? | -/4` },
    { inst: 'strings', gain: 0.08, notes: `-/4 | -/4 | -/4 | -/4 | D3+A3+F4/4 | A3+C4+E4/4 | E3+B3+G4/4 | A3+C4+E4/4 | A3+C4+F4/4 | G3+C4+E4/4 | G3+B3+D4/4 | F3+A3+D4/4 | A3+C4+E4/4 | G3+B3+E4/4 | F3+A3+C4/4 | A2+E3+B3/4` },
  ] },
  end_ask: { bpm: 60, beats: 4, wet: 0.48, peak: 0.62, once: true, parts: [
    { inst: 'bell', gain: 0.24, notes: `A2/16 | F2?/16 | C3/16 | A2?/16`, loose: true },
    { inst: 'musicbox', gain: 0.17, notes: `A5 E5 C6 G5 | A5/4? | -/4 | -/4 | -/4 | -/4 | -/4 | -/4 | A5? E5? C6? G5? | A5/4? | E6?/2 D6?/2 | C6/4? | -/4 | -/4 | A5? E5? C6? G5? | A5/4?` },
    { inst: 'flute', gain: 0.12, notes: `-/4 | -/4 | E5/3 D5 | C5/2 A4/2 | F5/2 E5 C5 | D5/4 | G5/3 E5 | A5!/4 | G5/2 E5/2 | F5/2 A5/2 | G5/3 E5 | D5/4 | C5/2 D5 E5 | C5/4 | -/4 | -/4` },
    { inst: 'piano', gain: 0.14, sustain: 1.8, notes: `-/4 | -/4 | A2 E3/.5 A3/.5 C4 E4 | F2 C3/.5 F3/.5 A3 C4 | F2 C3/.5 F3/.5 A3 C4 | G2 D3/.5 G3/.5 B3 D4 | C3 G3/.5 C4/.5 E4 G4 | F2 C3/.5 F3/.5 A3 C4 | C3 G3/.5 C4/.5 E4 G4 | D3 A3/.5 D4/.5 F4 A4 | C3 G3/.5 C4/.5 E4 G4 | G2 D3/.5 G3/.5 B3 D4 | F2 C3/.5 F3/.5 A3 C4 | A2 E3/.5 A3/.5 C4 E4 | F2+C3/4? | C3+G3+E4/4?` },
    { inst: 'strings', gain: 0.09, notes: `-/4 | -/4 | A3+C4+E4/4 | F3+A3+C4/4 | F3+A3+C4/4 | G3+B3+D4/4 | G3+C4+E4/4 | A3+C4+F4/4 | G3+C4+E4/4 | F3+A3+D4/4 | G3+C4+E4/4 | G3+B3+D4/4 | F3+A3+C4/4 | A3+C4+E4/4 | F3+A3+C4/4 | G3+C4+E4/4` },
  ] },
  // «home»: el tema de Mio entero, de día y con el traqueteo del tren debajo. Por fin en mayor.
  end_home: { bpm: 76, beats: 4, wet: 0.38, peak: 0.64, once: true, parts: [
    { inst: 'brush', gain: 0.085, notes: `x15( A3/.5 A3?/.25 A3?/.25 -/1 A3/.5 A3?/.25 A3?/.25 -/1 ) | -/4` },
    { inst: 'piano', gain: 0.13, sustain: 1.7, notes: `F2 C3/.5 F3/.5 A3/.5 C4/.5 A3/.5 F3/.5 | C3 G3/.5 C4/.5 E4/.5 G4/.5 E4/.5 C4/.5 | G2 D3/.5 G3/.5 B3/.5 D4/.5 B3/.5 G3/.5 | A2 E3/.5 A3/.5 C4/.5 E4/.5 C4/.5 A3/.5 | F2 C3/.5 F3/.5 A3/.5 C4/.5 A3/.5 F3/.5 | C3 G3/.5 C4/.5 E4/.5 G4/.5 E4/.5 C4/.5 | G2 D3/.5 G3/.5 B3/.5 D4/.5 B3/.5 G3/.5 | C3 G3/.5 C4/.5 E4/.5 G4/.5 E4/.5 C4/.5 | F2 C3/.5 F3/.5 A3/.5 C4/.5 A3/.5 F3/.5 | G2 D3/.5 G3/.5 B3/.5 D4/.5 B3/.5 G3/.5 | E2 B2/.5 E3/.5 G3/.5 B3/.5 G3/.5 E3/.5 | A2 E3/.5 A3/.5 C4/.5 E4/.5 C4/.5 A3/.5 | D3 A3/.5 D4/.5 F4/.5 A4/.5 F4/.5 D4/.5 | G2 D3/.5 G3/.5 B3/.5 D4/.5 B3/.5 G3/.5 | C3 G3/.5 C4/.5 E4/.5 G4/.5 E4/.5 C4/.5 | C2+C3+G3/4?` },
    { inst: 'piano', gain: 0.30, sustain: 1.4, notes: `A4! E4 C5! G4 | A4/2 G4/2 | B4 D5 G5 D5 | E5/3 C5 | A5! E5 C6! G5 | G5/3 E5 | D5 E5 G5/2 | E5/4 | F5!/1.5 E5/.5 C5 A4 | D5/2 B4 D5 | E5!/1.5 D5/.5 B4 G4 | C5/3 A4 | D5 F5 A5!/2 | G5/1.5 F5/.5 D5 B4 | C5/4 | C5+E5+G5+C6/4?` },
    { inst: 'strings', gain: 0.085, notes: `-/4 | -/4 | B3+D4+G4/4 | A3+C4+E4/4 | A3+C4+F4/4 | G3+C4+E4/4 | G3+B3+D4/4 | G3+C4+E4/4 | A3+C4+F4/4 | B3+D4+G4/4 | G3+B3+E4/4 | A3+C4+E4/4 | A3+D4+F4/4 | B3+D4+G4/4 | G3+C4+E4/4 | G3+C4+E4/4` },
    { inst: 'flute', gain: 0.095, notes: `-/4 | -/4 | -/4 | -/4 | -/2 C5 D5 | E5/4 | B4/2 D5/2 | C5/3 G4 | A4/2 C5/2 | B4 D5 G5/2 | G5/3 E5 | E5/2 C5/2 | F5/3 A5 | B5/2 G5/2 | E5/4 | G5/4?` },
    { inst: 'musicbox', gain: 0.07, notes: `A5? E5? C6? G5? | A5/4? | -/4 | -/4 | -/4 | -/2 C6?/.5 E6?/.5 G6? | -/4 | -/4 | -/4 | -/4 | -/4 | -/4 | -/4 | -/4 | A5? E5? C6? G5? | C6+G6/4?` },
  ] },
  // Puzle resuelto: las cuatro campanas, deprisa y en su sitio.
  solved: { bpm: 132, beats: 4, wet: 0.40, peak: 0.40, once: true, parts: [
    { inst: 'musicbox', gain: 0.22, notes: `A5/.5 E5/.5 C6/.5 G5/.5 A5+E6/2` }, { inst: 'piano', gain: 0.16, sustain: 2.2, notes: `A3+E4/2? A3+C4+E4/2?` },
  ] },
};

// ---------------------------------------------------------------- Lectura de la partitura
const STEP = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, pitch = (t) => { const m = /^([A-G])(#|b)?(-?\d)$/.exec(t); if (!m) throw new Error(`nota desconocida: ${t}`); return 12 * (+m[3] + 1) + STEP[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0); };
const unroll = (s) => { let o = s; for (;;) { const m = /x(\d+)\(([^()]*)\)/.exec(o); if (!m) return o; o = o.slice(0, m.index) + Array(+m[1]).fill(m[2].trim()).join(' | ') + o.slice(m.index + m[0].length); } };
function read(name, part, beats) { // -> [tiempo, midi, fuerza, duración] en tiempos
  const out = []; let t = 0, bar = 0; for (const raw of unroll(part.notes).split(/\s+/)) { if (!raw) continue; if (raw === '|') { if (!part.loose && t > bar && Math.abs((t - bar) % beats) > 1e-6 && Math.abs((t - bar) % beats - beats) > 1e-6) throw new Error(`${name}/${part.inst}: compás de ${(t - bar).toFixed(2)} tiempos antes de «|» en el tiempo ${t}`); bar = t; continue; }
    const m = /^(-|[A-G#b\d+]+?)([!?]?)(?:\/([\d.]+))?([!?]?)$/.exec(raw); if (!m) throw new Error(`${name}/${part.inst}: no entiendo «${raw}»`); const d = m[3] ? +m[3] : 1, a = m[2] || m[4], v = a === '!' ? 1.18 : a === '?' ? 0.66 : 0.92; if (m[1] !== '-') for (const n of m[1].split('+')) out.push([t, pitch(n), v, d]); t += d; }
  return { notes: out, beats: t };
}

// ---------------------------------------------------------------- Instrumentos: suman una nota en o. f frecuencia, v fuerza, d segundos
const env2 = (t, d, a, r) => Math.min(1, t / a) * Math.min(1, Math.max(0, (d + r - t) / r)), each = (o, at, sec, fn) => { const s = Math.round(at * SR), n = Math.min(o.length - s, Math.round(sec * SR)); for (let i = 0; i < n; i++) o[s + i] += fn(i / SR, i); };
const INST = {
  piano: (o, a, f, v, d, pan) => piano(o, a, f, v, d, pan),
  koto: (o, a, f, v, d, pan, r) => { const n = Math.round(SR / f), line = new Float32Array(n), lp = new LP(3800); for (let i = 0; i < n; i++) line[i] = lp.run(r() * 2 - 1) * 1.6; let y = 0, dc = 0; const k = 0.9965 - 0.0009 * (f / 440); each(o, a, Math.min(3.2, d * 1.2 + 1.8), (t, i) => { const p = i % n, x = line[p]; line[p] = k * (0.5 * x + 0.5 * line[(p + 1) % n]); y = x; dc += 0.002 * (y - dc); return pan * v * (y - dc) * (1 + 0.35 * Math.exp(-t * 60)); }); },
  flute: (o, a, f, v, d, pan, r) => { const b = new BP(f * 1.01, 9), b2 = new BP(f * 3, 3); let ph = r(); each(o, a, d + 0.16, (t) => { const vib = 1 + 0.0065 * Math.sin(TAU * 4.9 * t) * Math.min(1, t / 0.7) - 0.022 * Math.exp(-t * 16); ph += f * vib / SR; const e = env2(t, d, 0.085, 0.16) * (0.86 + 0.14 * Math.sin(TAU * 4.9 * t + 1) * Math.min(1, t / 0.7)), x = r() * 2 - 1; return pan * v * e * (Math.sin(TAU * ph) + 0.24 * Math.sin(TAU * 2 * ph) + 0.09 * Math.sin(TAU * 3 * ph) + b.run(x) * 0.55 + b2.run(x) * 0.10 * (1 + 3 * Math.exp(-t * 22))); }); },
  musicbox: (o, a, f, v, d, pan) => each(o, a, 3.4, (t) => pan * v * (Math.sin(TAU * f * t) * Math.exp(-t * 1.9) + 0.34 * Math.sin(TAU * f * 3.02 * t) * Math.exp(-t * 4.6) + 0.16 * Math.sin(TAU * f * 6.1 * t) * Math.exp(-t * 11) + 0.10 * Math.sin(TAU * f * 0.5 * t) * Math.exp(-t * 3)) * Math.min(1, t / 0.0016)),
  strings: (o, a, f, v, d, pan, r) => { const l = new LP(1500), l2 = new LP(2400), P = Array.from({ length: 5 }, () => r()), D = [-0.0042, -0.0019, 0.0002, 0.0021, 0.0040]; each(o, a, d + 1.1, (t) => { let x = 0; for (let k = 0; k < 5; k++) { P[k] += f * (1 + D[k] + 0.0016 * Math.sin(TAU * (4.4 + k * 0.23) * t + k)) / SR; x += (P[k] % 1) * 2 - 1; } return pan * v * 0.42 * l2.run(l.run(x)) * env2(t, d, Math.min(1.1, d * 0.4), 1.1); }); },
  cello: (o, a, f, v, d, pan, r) => { const l = new LP(900), b = new BP(420, 1.4); let p = r(), q = r(); each(o, a, d + 0.14, (t) => { p += f / SR; q += f * 1.004 / SR; const x = (p % 1) + (q % 1) - 1; return pan * v * (l.run(x) * 1.2 + b.run(x) * 0.6 + (r() - 0.5) * 0.10 * Math.exp(-t * 40)) * env2(t, d * 0.82, 0.012, 0.12) * (0.55 + 0.45 * Math.exp(-t * 6)); }); },
  tremolo: (o, a, f, v, d, pan, r) => { const l = new LP(2600), P = [r(), r(), r()], D = [-0.004, 0, 0.0045]; each(o, a, d + 0.1, (t) => { let x = 0; for (let k = 0; k < 3; k++) { P[k] += f * (1 + D[k]) / SR; x += (P[k] % 1) * 2 - 1; } const s = d > 2 ? 0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, t / d)) ** 1.5 : 1; return pan * v * 0.6 * l.run(x) * env2(t, d, Math.min(0.4, d * 0.15), 0.1) * s * (0.5 + 0.5 * Math.sin(TAU * 11.2 * t) ** 2); }); },
  brass: (o, a, f, v, d, pan, r) => { const l = new LP(300), P = [r(), r()]; each(o, a, d + 0.3, (t, i) => { if (i % 64 === 0) l.set(260 + 1700 * Math.min(1, t / 0.10) * Math.exp(-t * 0.9)); let x = 0; for (let k = 0; k < 2; k++) { P[k] += f * (1 + (k ? 0.005 : -0.004)) * (1 - 0.03 * Math.exp(-t * 25)) / SR; x += (P[k] % 1) * 2 - 1; } return pan * v * Math.tanh(l.run(x) * 1.6) * env2(t, d, 0.035, 0.3); }); },
  bass: (o, a, f, v, d, pan) => each(o, a, d + 0.3, (t) => pan * v * (Math.sin(TAU * f * t) + 0.35 * Math.sin(TAU * 2 * f * t) * Math.exp(-t * 3)) * env2(t, d, 0.012, 0.28) * (0.45 + 0.55 * Math.exp(-t * 1.8))),
  bell: (o, a, f, v, d, pan) => each(o, a, 9, (t) => pan * v * [[1, 1, 0.32], [2.02, 0.6, 0.55], [2.76, 0.5, 0.75], [4.1, 0.3, 1.3], [5.43, 0.2, 2.1]].reduce((s, [m, g, k]) => s + g * Math.sin(TAU * f * m * t + 0.02 * Math.sin(TAU * 0.7 * t)) * Math.exp(-t * k), 0) * Math.min(1, t / 0.004)),
  taiko: (o, a, f, v, d, pan, r) => { const hi = f > 80, l = new LP(hi ? 1400 : 700), f0 = hi ? 128 : 74; each(o, a, 1.1, (t) => pan * v * (Math.sin(TAU * (f0 * t + (hi ? 1.2 : 1.7) * (1 - Math.exp(-t * 26)))) * Math.exp(-t * (hi ? 9 : 5)) * 1.1 + l.run(r() * 2 - 1) * Math.exp(-t * (hi ? 45 : 34)) * 1.5)); },
  click: (o, a, f, v, d, pan, r) => { const b = new BP(2650, 9), b2 = new BP(5600, 11); each(o, a, 0.16, (t) => { const x = t < 0.0024 ? (r() * 2 - 1) * 9 : 0; return pan * v * (b.run(x) + 0.6 * b2.run(x)) * Math.exp(-t * 36); }); },
  brush: (o, a, f, v, d, pan, r) => { const b = new BP(2300, 0.8), l = new LP(180); each(o, a, 0.22, (t) => { const x = r() * 2 - 1; return pan * v * (b.run(x) * Math.exp(-t * 24) + l.run(x) * 3 * Math.exp(-t * 18)); }); },
  drone: (o, a, f, v, d, pan, r) => { const l = new LP(240), ph = r() * 6; each(o, a, d + 2, (t) => pan * v * (0.8 * Math.sin(TAU * f * t + ph) + 0.55 * Math.sin(TAU * f * 1.006 * t) + 0.30 * Math.sin(TAU * f * 1.498 * t + ph) * (0.5 + 0.5 * Math.sin(TAU * 0.083 * t)) + l.run(r() * 2 - 1) * 0.35) * env2(t, d, 1.6, 2) * (0.75 + 0.25 * Math.sin(TAU * 0.131 * t + ph))); },
};
const PAN = { koto: 0.30, flute: 0.62, musicbox: 0.70, cello: 0.36, brass: 0.44, click: 0.74, bell: 0.40, brush: 0.55 };
// Programa General MIDI de cada instrumento, para abrir las piezas en cualquier editor.
const GM = { piano: 0, koto: 107, flute: 77, musicbox: 10, strings: 48, cello: 42, tremolo: 44, brass: 57, bass: 32, bell: 14, taiko: 116, click: 115, brush: 126, drone: 89 };

function midi(name, S, parts) {
  const vlq = (n) => { const b = [n & 127]; while ((n >>= 7)) b.unshift((n & 127) | 128); return b; }, chunk = (id, d) => { const h = Buffer.alloc(8); h.write(id); h.writeUInt32BE(d.length, 4); return Buffer.concat([h, Buffer.from(d)]); }, text = (k, s) => [0, 255, k, s.length, ...Buffer.from(s)], T = 480, us = Math.round(6e7 / S.bpm);
  const tracks = [chunk('MTrk', [...text(3, `Summer Tide - ${name}`), 0, 255, 81, 3, us >> 16 & 255, us >> 8 & 255, us & 255, 0, 255, 88, 4, S.beats, 2, 24, 8, 0, 255, 47, 0])];
  parts.forEach(({ part, notes }, k) => { const ch = k % 16 === 9 ? 15 : k % 16, ev = notes.flatMap(([t, n, v, d]) => [[Math.round(t * T), 1, 0x90 | ch, n, Math.min(127, Math.round(v * 78))], [Math.round((t + d * 0.96) * T), 0, 0x80 | ch, n, 0]]).sort((a, b) => a[0] - b[0] || a[1] - b[1]); let at = 0; const d = [...text(3, part.inst), 0, 0xC0 | ch, GM[part.inst]]; for (const [t, , ...m] of ev) { d.push(...vlq(t - at), ...m); at = t; } d.push(0, 255, 47, 0); tracks.push(chunk('MTrk', d)); });
  const h = Buffer.alloc(6); h.writeUInt16BE(1, 0); h.writeUInt16BE(tracks.length, 2); h.writeUInt16BE(T, 4); const dir = resolve(import.meta.dirname, '../../game/music'); mkdirSync(dir, { recursive: true }); writeFileSync(`${dir}/${name}.mid`, Buffer.concat([chunk('MThd', h), ...tracks]));
}

function render(name, S) {
  const parts = S.parts.map((part) => ({ part, ...read(name, part, S.beats) })), beats = Math.max(...parts.map((p) => p.beats)); for (const p of parts) if (Math.abs(p.beats - beats) > 1e-6) throw new Error(`${name}: ${p.part.inst} dura ${p.beats} tiempos y la pieza, ${beats}`);
  const Q = 60 / S.bpm, sec = beats * Q, tail = S.once ? 4.5 : 1.6, chans = [0, 1].map((ch) => { const o = buf(sec + tail); for (const { part, notes } of parts) { const r = rng(part.inst.length * 97 + name.length * 13 + ch * (part.inst === 'strings' || part.inst === 'drone' ? 7 : 0)), hum = rng(31 + part.inst.length); for (const [t, n, v, d] of notes) { const x = PAN[part.inst] ?? Math.min(1, Math.max(0, (n - 40) / 48)), pan = (ch ? 0.52 + 0.48 * x : 1 - 0.48 * x), tight = /taiko|click|brush|drone/.test(part.inst), a = Math.max(0, t * Q + (tight ? 0 : hum.r(-0.012, 0.012))), g = part.gain * v * hum.r(0.92, 1.06), len = d * Q * (part.sustain || 1); INST[part.inst](o, a, N(n), g, len, pan, r); if (!S.once && a < 1.6) INST[part.inst](o, a + sec, N(n), g, len, pan, r); } } const lp = new LP(9000); for (let i = 0; i < o.length; i++) o[i] = lp.run(o[i]); return reverb(o, 3.2, S.wet, 5 + ch).slice(0, o.length); });
  save(`mus_${name}`, S.once ? chans : seamless(chans, sec, 1.4), S.peak, !S.once); midi(name, S, parts); console.log(`mus_${name}: ${sec.toFixed(1)} s, ${parts.reduce((a, p) => a + p.notes.length, 0)} notas`);
}
const only = process.argv[2]; for (const [n, S] of Object.entries(SCORES)) if (!only || new RegExp(only).test(n)) render(n, S);
