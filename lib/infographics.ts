/**
 * Data for the diagrams. Kept deliberately to well-documented, encyclopedic facts.
 * Every item here is covered by the sources at the bottom, which also appear on /sources.
 */

export interface TimelineEvent {
  year: string;
  title: string;
  text: string;
}

export const ORIGINS_TIMELINE: TimelineEvent[] = [
  { year: '1954', title: 'ArmaLite founded', text: 'Set up as a small arms division of Fairchild Engine and Airplane Corporation to work with aircraft-grade alloys and plastics.' },
  { year: '1956', title: 'AR-10', text: 'Eugene Stoner designs a 7.62 mm rifle with an aluminium receiver and his gas system. "AR" stands for ArmaLite Rifle.' },
  { year: '1957', title: 'AR-15', text: 'Scaled down to a small, fast .223 calibre cartridge after a US Army request for a lighter rifle.' },
  { year: '1959', title: 'Rights sold to Colt', text: 'ArmaLite sells the AR-10 and AR-15 designs to Colt.' },
];

export const ADOPTION_TIMELINE: TimelineEvent[] = [
  { year: '1962', title: 'First military buyers', text: 'The US Air Force and others order Colt AR-15s for testing and limited issue.' },
  { year: '1964', title: 'M16 and the SP1', text: 'The rifle enters US service as the M16. Colt begins selling a semi-automatic civilian version, the SP1.' },
  { year: '1967', title: 'M16A1', text: 'Standardised after reliability problems in Vietnam, with a forward assist and a chrome-plated chamber.' },
  { year: '1983', title: 'M16A2', text: 'Heavier barrel profile, faster rifling twist for the newer NATO ammunition, and revised sights.' },
  { year: '1994', title: 'M4 carbine', text: 'A shorter carbine version is adopted and later becomes the standard US Army individual weapon.' },
];

export interface PartInfo {
  key: string;
  name: string;
  text: string;
  /** GLB node names (BRIEF.md 3D contract) highlighted together */
  nodes: string[];
}

export const PARTS: PartInfo[] = [
  { key: 'lower', name: 'Lower receiver', text: 'The serialised part in the US. Holds the magazine well, the fire control group and the buffer tube.', nodes: ['lower_receiver'] },
  { key: 'upper', name: 'Upper receiver', text: 'Houses the bolt carrier group and holds the barrel. Pivots open from the lower on two pins.', nodes: ['upper_receiver'] },
  { key: 'barrel', name: 'Barrel', text: 'Rifled tube the bullet travels through. Length and twist rate shape how the rifle performs.', nodes: ['barrel'] },
  { key: 'gas', name: 'Gas block and tube', text: 'Bleed a little propellant gas from the barrel back to the action to cycle it.', nodes: ['gas_block', 'gas_tube'] },
  { key: 'handguard', name: 'Handguard', text: 'Protects the hand from barrel heat and gives a place to mount accessories.', nodes: ['handguard'] },
  { key: 'bcg', name: 'Bolt carrier group', text: 'The moving heart of the rifle. The carrier and rotating bolt lock, unlock, extract and feed.', nodes: ['bolt_carrier', 'bolt'] },
  { key: 'charging', name: 'Charging handle', text: 'Pulls the bolt carrier to the rear by hand to load or clear the rifle.', nodes: ['charging_handle'] },
  { key: 'buffer', name: 'Buffer system', text: 'Buffer tube, buffer and action spring absorb recoil and return the carrier forward.', nodes: ['buffer_tube', 'buffer', 'action_spring'] },
  { key: 'fcg', name: 'Fire control group', text: 'Trigger, hammer and disconnector. On civilian rifles it fires one shot per trigger pull: semi-automatic only.', nodes: ['trigger_group'] },
  { key: 'stock', name: 'Stock', text: 'Fixed or adjustable. Covers the buffer tube and sets the length of pull.', nodes: ['stock'] },
  { key: 'grip', name: 'Pistol grip', text: 'The firing hand holds here, with the trigger finger resting along the frame.', nodes: ['pistol_grip'] },
  { key: 'mag', name: 'Magazine', text: 'Detachable box that holds cartridges under spring pressure and presents them to the bolt.', nodes: ['magazine'] },
  { key: 'muzzle', name: 'Muzzle device', text: 'Flash hider, brake or compensator threaded on the end of the barrel.', nodes: ['muzzle_device'] },
  { key: 'rail', name: 'Optics rail', text: 'Flat-top Picatinny rail for sights and optics, standardised as MIL-STD-1913.', nodes: ['rail_optic'] },
];

export interface CycleStep {
  name: string;
  text: string;
  /** 0 = bolt carrier fully forward, 1 = fully rearward */
  travel: number;
}

export const CYCLE_STEPS: CycleStep[] = [
  { name: 'Firing', text: 'The hammer strikes the firing pin, which ignites the primer.', travel: 0 },
  { name: 'Unlocking', text: 'Gas pushes the carrier back; a cam pin rotates the bolt out of its locking lugs.', travel: 0.1 },
  { name: 'Extracting', text: 'The extractor pulls the spent case out of the chamber.', travel: 0.4 },
  { name: 'Ejecting', text: 'The ejector flips the case out through the ejection port.', travel: 0.7 },
  { name: 'Cocking', text: 'The carrier rides over the hammer and pushes it back to be caught.', travel: 1 },
  { name: 'Feeding', text: 'The action spring drives the carrier forward and the bolt strips a fresh round.', travel: 0.65 },
  { name: 'Chambering', text: 'The round is pushed into the chamber.', travel: 0.25 },
  { name: 'Locking', text: 'The bolt rotates its lugs into the barrel extension. Ready for the next trigger pull.', travel: 0 },
];

export interface Caliber {
  name: string;
  year: string;
  note: string;
  bullet: string;
}

export const CALIBERS: Caliber[] = [
  { name: '5.56x45mm NATO / .223 Rem', year: '1964 / 1980', note: 'The original pairing. .223 Remington arrived in 1964; 5.56 NATO was standardised by NATO in 1980.', bullet: '.224 in' },
  { name: '.300 AAC Blackout', year: '2011', note: 'Heavier .30 calibre bullet from a standard magazine and bolt. Popular with suppressors.', bullet: '.308 in' },
  { name: '6.5 Grendel', year: '2003', note: 'Longer range performance within the AR-15 envelope. Uses a larger-face bolt.', bullet: '.264 in' },
  { name: '6mm ARC', year: '2020', note: 'Hornady cartridge built around the same bolt face as 6.5 Grendel.', bullet: '.243 in' },
  { name: '.450 Bushmaster', year: '2007', note: 'Large straight-walled hunting cartridge for the AR-15 platform.', bullet: '.452 in' },
];

export const TWIST_RATES = [
  { rate: '1:12', era: 'Early M16 / M16A1', note: 'Suited lighter 55 grain bullets.' },
  { rate: '1:7', era: 'M16A2 and M4', note: 'Stabilises longer, heavier bullets such as 62 grain NATO SS109.' },
  { rate: '1:8 to 1:9', era: 'Common civilian', note: 'A middle ground across popular bullet weights.' },
];

export const LAW_TIMELINE: TimelineEvent[] = [
  { year: '1791', title: 'Second Amendment', text: 'Ratified as part of the Bill of Rights.' },
  { year: '1934', title: 'National Firearms Act', text: 'Taxes and registers machine guns, short-barrelled rifles, suppressors and other listed items.' },
  { year: '1968', title: 'Gun Control Act', text: 'Expands federal licensing of dealers and defines categories of prohibited persons.' },
  { year: '1986', title: 'Firearm Owners Protection Act', text: 'Includes a ban on civilian possession of machine guns made after May 19, 1986.' },
  { year: '1994', title: 'Federal assault weapons ban', text: 'Restricts listed rifles and features and magazines over 10 rounds for ten years.' },
  { year: '2004', title: 'Ban expires', text: 'Congress does not renew it and the federal ban sunsets in September 2004.' },
  { year: '2008', title: 'D.C. v. Heller', text: 'The Supreme Court holds that the Second Amendment protects an individual right.' },
  { year: '2010', title: 'McDonald v. Chicago', text: 'That right applies to the states through the Fourteenth Amendment.' },
  { year: '2022', title: 'NYSRPA v. Bruen', text: 'Gun laws are measured against the nation\'s historical tradition of firearm regulation.' },
  { year: '2024', title: 'United States v. Rahimi', text: 'The Court applies and clarifies the Bruen history test.' },
];

export const FOUR_RULES = [
  { n: 1, title: 'Treat every firearm as loaded', text: 'Even when you have just checked it. Check it again.' },
  { n: 2, title: 'Never point the muzzle at anything you are not willing to destroy', text: 'Muzzle awareness is constant, loaded or not.' },
  { n: 3, title: 'Keep your finger off the trigger until your sights are on target', text: 'Index the finger along the frame until you have decided to fire.' },
  { n: 4, title: 'Be sure of your target and what is beyond it', text: 'A bullet does not stop where you want it to.' },
];

export const SAFETY_EXTRAS = [
  { title: 'Storage', text: 'Unloaded, locked, and out of reach of children and unauthorised people. Ammunition stored separately where practical.' },
  { title: 'Training', text: 'Instruction from a qualified instructor, eye and ear protection, and regular supervised practice at a range.' },
];

export const FUTURE_FRONTS = [
  { title: 'Materials', text: 'Lighter alloys, polymers and composites keep chasing weight down without losing strength.' },
  { title: 'Suppressors and hearing', text: 'Suppressors are increasingly discussed as hearing protection, and their legal status remains contested.' },
  { title: 'Optics and electronics', text: 'Red dots, magnified optics and digital sights keep getting smaller and more capable.' },
  { title: 'New cartridges', text: 'Cartridges such as 6mm ARC show the platform still adapting to new ammunition.' },
  { title: 'Legal fights ahead', text: 'Cases applying Bruen to state laws continue to move through the courts.' },
];

export const INFOGRAPHIC_SOURCES = [
  { title: 'AR-15 style rifle (Wikipedia)', url: 'https://en.wikipedia.org/wiki/AR-15_style_rifle' },
  { title: 'ArmaLite AR-15 (Wikipedia)', url: 'https://en.wikipedia.org/wiki/ArmaLite_AR-15' },
  { title: 'M16 rifle (Wikipedia)', url: 'https://en.wikipedia.org/wiki/M16_rifle' },
  { title: 'M4 carbine (Wikipedia)', url: 'https://en.wikipedia.org/wiki/M4_carbine' },
  { title: 'Picatinny rail (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Picatinny_rail' },
  { title: '.300 AAC Blackout (Wikipedia)', url: 'https://en.wikipedia.org/wiki/.300_AAC_Blackout' },
  { title: '6.5mm Grendel (Wikipedia)', url: 'https://en.wikipedia.org/wiki/6.5mm_Grendel' },
  { title: '6mm ARC (Wikipedia)', url: 'https://en.wikipedia.org/wiki/6mm_ARC' },
  { title: '.450 Bushmaster (Wikipedia)', url: 'https://en.wikipedia.org/wiki/.450_Bushmaster' },
  { title: 'National Firearms Act (ATF)', url: 'https://www.atf.gov/rules-and-regulations/national-firearms-act' },
  { title: 'Gun Control Act (ATF)', url: 'https://www.atf.gov/rules-and-regulations/gun-control-act' },
  { title: 'Federal Assault Weapons Ban (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Federal_Assault_Weapons_Ban' },
  { title: 'District of Columbia v. Heller, 554 U.S. 570 (2008)', url: 'https://www.law.cornell.edu/supremecourt/text/07-290' },
  { title: 'McDonald v. City of Chicago, 561 U.S. 742 (2010)', url: 'https://www.law.cornell.edu/supremecourt/text/08-1521' },
  { title: 'NYSRPA v. Bruen, 597 U.S. 1 (2022)', url: 'https://www.supremecourt.gov/opinions/21pdf/20-843_7j80.pdf' },
  { title: 'United States v. Rahimi, 602 U.S. 680 (2024)', url: 'https://www.supremecourt.gov/opinions/23pdf/22-915_8o6b.pdf' },
  { title: 'Gun safety and the four rules (Wikipedia)', url: 'https://en.wikipedia.org/wiki/Gun_safety' },
  { title: 'NRA gun safety rules', url: 'https://gunsafetyrules.nra.org/' },
];
