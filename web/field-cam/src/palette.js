/** 表面类型依次为混凝土、金属、地坪、发光、抹灰、标识、玻璃和条纹。 */
const steel = (color, props) => ({ color, type: 1, density: 10, ...props });
const plaster = (color, props) => ({ color, type: 4, ...props });
const concrete = (color, props) => ({ color, type: 0, ...props });
const signal = (color) => ({ color, type: 3, density: 0, shadow: false });
export const finish = {
  steel,
  plaster,
  concrete,
  signal,
  iron: steel(0x58646b),
  dark: steel(0x343d40),
  black: steel(0x191f20),
  zinc: steel(0xb2b9b4),
  rust: steel(0x905434),
  safety: steel(0xf4b12d),
  pipe: steel(0xcd4b21),
  blue: steel(0x25687b),
  chalk: plaster(0xb5b9ae),
  stripe: { color: 0xf9b328, type: 7, density: 8 },
  curtain: steel(0x646968),
  wall: concrete(0xbec0b9, { collision: true }),
  beam: concrete(0x959994),
  green: plaster(0x397778),
  sill: concrete(0xa2a7a5),
  tile: plaster(0xbebdb1),
  tube: signal(0xdbf7ff),
  warm: signal(0xffb760),
  led: signal(0xff3421),
};
