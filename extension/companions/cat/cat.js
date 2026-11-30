// =============================================
// Reimagined for Rhythia — the black cat
// =============================================
// A low-poly 3D cat (lowpoly.js, its faces in lowpoly-model.js) in a Santa hat. Three poses: sitting, a loaf,
// swaying. Click: it is petted (sounds.js: a purr or a meow). What create()
// returns is described in companions/host.js.
//
// ctx.options: { catPose: 'sit' | 'loaf' | 'sway' }

var RhythiaX = RhythiaX || {};
RhythiaX.Pets = RhythiaX.Pets || {};

RhythiaX.Pets.cat = Object.assign(RhythiaX.Pets.cat || {}, {
  name: 'Cat',
  create: ctx => RhythiaX.Pets.cat.lowpoly(ctx),
});
