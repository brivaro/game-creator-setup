// Sitios a los que se puede ir desde el panel F3. Cada uno: nombre, metro del recorrido que da la hora, dónde te deja (suelo) y hacia dónde miras.
import * as L from './layout.mjs'; import { story } from './story.mjs'; import { FARMHOUSE } from './farm.mjs'; import { BRIDGE } from './regions.mjs'; import { deck, W as WORKS } from './works.mjs';
const of = (zone, id) => story[zone].find((o) => o.id === id)?.p ?? (() => { throw new Error(`No existe ${zone}/${id}`); })();
const yaw = (a, b) => +(Math.atan2(-(b[0] - a[0]), -(b[2] - a[2])) * 57.2958).toFixed(1), r = (v) => +v.toFixed(2);
const road = (name, s) => { const p = L.along(Math.max(1, s)), q = L.along(s + 4); return { name, s: r(s), p: p.map(r), yaw: yaw(p, q) }; };
// Junto a un objeto de la historia: de pie en p + [dx, dz], mirándolo.
const by = (name, s, zone, id, dx, dz) => { const q = of(zone, id), p = [q[0] + dx, q[1], q[2] + dz]; return { name, s: r(s), p: p.map(r), yaw: yaw(p, q) }; };
const S = L.s, F = FARMHOUSE, WALK = [1, 5].map((d) => deck(BRIDGE).at(WORKS.stairIn[1] + d, (WORKS.inner + WORKS.outer) / 2, WORKS.floor));
export const PLACES = [
  road('Andén', 1.5), by('Estación: reloj y llaves', S('puerta') - 2, 'apeadero', 'HallClock', -1.2, 1.4), road('Plaza y bici', S('plaza') + 1),
  road('Arrozales', S('camino') + 4), road('Granja y máquina', S('granja') - 3), road('Bosque sagrado', S('compuertas') + 24), road('Verja del candado', S('cruce') - 44), { name: 'Casona por dentro', s: r(S('cruce') - 40), p: F.wake.stand.map(r), yaw: F.wake.ry + 180 },
  road('Paso a nivel', S('cruce') - 3), road('Puente', S('puente') + 4), { name: 'Bajo el puente: pasarela', s: r(L.sAt(...[0, 2].map((i) => WALK[0][i]))), p: WALK[0].map(r), yaw: yaw(WALK[0], WALK[1]) }, by('Caseta del farero', S('mirador') - 10, 'puente', 'KeeperLog', -1.2, -0.6), road('Mirador y telescopio', S('mirador') - 2), road('Feria del puente', L.sAt(352, -290)),
  road('Llegada a la isla', S('isla') + 4), by('Lonja', S('puerto') + 2, 'puerto', 'MarketIn', 0.6, 1.4), by('Cámara de hielo', S('puerto') + 2, 'puerto', 'IceDoor', 0, 1.6), by('Escuela: aula', S('puerto') + 8, 'puerto', 'Register', -1.2, 1.2), by('Escuela: sala de música', S('puerto') + 8, 'puerto', 'MusicKeys', -1.4, 0.4),
  road('Escalera', S('escalera') + 2), road('Calle: teléfono', L.sAt(514.5, -374) - 6), by('Baño público', L.sAt(511, -405), 'calle', 'BathEnter', 0.4, 0), by('Callejón y caldera', L.sAt(511, -405), 'calle', 'LostBento', 1.3, 0.9), road('Campanillas', L.sAt(512, -385)),
  by('Casa de Mio', S('verja') + 5, 'casa', 'HouseEnter', 0.2, 0.6), by('Armario de Mio', S('verja') + 8, 'casa', 'ClosetDoor', 2.0, 0.1), road('Jardín', S('jardin') + 2), road('Laberinto', S('laberinto') + 1), by('Centro del laberinto', L.sAt(583, -404), 'laberinto', 'MazeWell', 0.4, 2.0),
  road('Santuario', S('santuario') + 5), road('Bajada de los molinillos', S('campana') + 40), road('Túnel', S('tunel') - 2), by('Objetos perdidos', S('tunel') + 40, 'tunel', 'DepotEnter', -0.4, 1.2), by('Señal y vagoneta', S('tunel') + 44, 'tunel', 'Handcar', -1.6, 0.9), road('Orilla', S('orilla') + 4), road('Última estación', S('andenmar') + 3),
];
