// The starting values of a controls playground: each control's own `value` (else off / first option / min), overridden by whatever init() put in s.v.
export const ctrlDefaults = controls => Object.fromEntries((controls || []).filter(k => k.type !== 'button').map(k => [k.id, k.value != null ? k.value : k.type === 'toggle' ? false : k.type === 'select' ? k.options[0] : k.min]));
export const ctrlStart = (controls, v) => ({ ...ctrlDefaults(controls), ...v });
