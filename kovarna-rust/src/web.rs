//! Most do webové verze. Stránka volá tyhle funkce a výsledky čte přímo z paměti modulu.
//! Každý svět má číslo, které dostane při založení.
use crate::flora::Plant;
use crate::terrain::{Planet, World};
use crate::rpg::{need, Class, Event, Item, Place, Rpg, SLOTS};
use crate::voxel::{Body, CUBE};
use std::cell::RefCell;
use std::collections::HashMap;

const SETUP: usize = 256;
#[derive(Default)]
struct State { worlds: HashMap<u32, World>, last: u32, setup: Vec<f64>, mesh: Vec<f32>, range: [f32; 2], out: Vec<f64>, rpg: Option<Rpg>, page: Vec<f64> }
thread_local!(static STATE: RefCell<State> = RefCell::new(State::default()));

fn state<T>(f: impl FnOnce(&mut State) -> T) -> T { STATE.with(|s| f(&mut s.borrow_mut())) }
fn world<T>(id: u32, none: T, f: impl FnOnce(&World) -> T) -> T { state(|s| s.worlds.get(&id).map_or(none, f)) }
/// Výsledek z několika čísel přečte stránka na adrese, kterou funkce vrátí.
fn give(s: &mut State, v: impl IntoIterator<Item = f64>) -> *const f64 { s.out.clear(); s.out.extend(v); s.out.as_ptr() }

/// Kam má stránka zapsat vlastnosti planety.
#[no_mangle]
pub extern "C" fn setup() -> *mut f64 { state(|s| { s.setup.resize(SETUP, 0.0); s.setup.as_mut_ptr() }) }

/// Založí svět podle zapsaných vlastností a vrátí jeho číslo.
#[no_mangle]
pub extern "C" fn world_new(seed: u32) -> u32 {
    state(|s| {
        s.setup.resize(SETUP, 0.0);
        let mut v = s.setup.iter().copied();
        let mut num = || v.next().unwrap_or(0.0);
        let (island, sea, hill, peak, mesa) = (num(), num(), num(), num(), num());
        let mut color = || [num(), num(), num()];
        let (grass, soil, rock, sand, snow) = ([color(), color()], color(), [color(), color()], color(), color());
        let leaf = { let n = color()[0] as usize; (0..n.min(8)).map(|_| color()).collect() };
        let ores = { let n = num() as usize; (0..n.min(16)).map(|_| ([num(), num(), num()], num())).collect() };
        let plants = { let n = num() as usize; (0..n.min(16)).map(|_| Plant { rate: num(), small: num(), large: num(), is_rock: num() > 0.0 }).collect() };
        s.last += 1;
        s.worlds.insert(s.last, World::new(seed, Planet { island, sea, hill, peak, mesa, grass, soil, rock, sand, snow, ores, plants, leaf }));
        s.last
    })
}
#[no_mangle]
pub extern "C" fn world_free(id: u32) { state(|s| { s.worlds.remove(&id); }) }
#[no_mangle]
pub extern "C" fn height(id: u32, x: f64, z: f64) -> f64 { world(id, 0.0, |w| w.height(x, z)) }

/// Spočítá síť čtverce. Vrací, kde v paměti leží.
#[no_mangle]
pub extern "C" fn chunk(id: u32, x: f64, z: f64, size: f64) -> *const f32 { state(|s| { if let Some(w) = s.worlds.get(&id) { s.range = w.chunk(x, z, size, &mut s.mesh); } s.mesh.as_ptr() }) }
#[no_mangle]
pub extern "C" fn mesh_len() -> usize { state(|s| s.mesh.len()) }
#[no_mangle]
pub extern "C" fn lowest() -> f32 { state(|s| s.range[0]) }
#[no_mangle]
pub extern "C" fn highest() -> f32 { state(|s| s.range[1]) }

// ---------- Kopání ----------
#[no_mangle]
pub extern "C" fn tile_open(id: u32, tx: i32, tz: i32) { state(|s| if let Some(w) = s.worlds.get_mut(&id) { let t = w.open_tile(tx, tz); s.range = [t.low, t.high]; }) }
#[no_mangle]
pub extern "C" fn block_mesh(id: u32, tx: i32, tz: i32, y: i32) -> *const f32 { state(|s| { s.mesh.clear(); if let Some(w) = s.worlds.get(&id) { w.block_mesh(tx, tz, y, &mut s.mesh); } s.mesh.as_ptr() }) }
/// Uložené hodnoty bloku. `create` ho případně založí, jinak vrací nulu.
#[no_mangle]
pub extern "C" fn block_data(id: u32, tx: i32, tz: i32, y: i32, create: u32) -> *const f32 {
    state(|s| match s.worlds.get_mut(&id) {
        Some(w) if create > 0 || w.block(tx, tz, y).is_some() => { let b = w.block_mut(tx, tz, y); debug_assert_eq!(b.len(), CUBE); b.as_ptr() }
        _ => std::ptr::null(),
    })
}
#[no_mangle]
pub extern "C" fn carve(id: u32, x: f64, y: f64, z: f64, r: f64, dig: u32) -> *const f64 {
    state(|s| { let Some(w) = s.worlds.get_mut(&id) else { return std::ptr::null() }; let b = w.carve([x, y, z], r, dig > 0); give(s, [b.changed, b.soil, b.rock].into_iter().chain(b.ores).map(f64::from)) })
}
#[no_mangle]
pub extern "C" fn node(id: u32, x: i32, y: i32, z: i32) -> f64 { world(id, 0.0, |w| w.node(x, y, z)) }
#[no_mangle]
pub extern "C" fn density(id: u32, x: f64, y: f64, z: f64) -> f64 { world(id, 0.0, |w| w.density([x, y, z])) }
#[no_mangle]
pub extern "C" fn floor(id: u32, x: f64, y: f64, z: f64) -> f64 { world(id, 0.0, |w| w.floor(x, y, z)) }
#[no_mangle]
pub extern "C" fn sky(id: u32, x: f64, y: f64, z: f64) -> f64 { world(id, 1.0, |w| w.sky(x, y, z)) }
/// Vzdálenost k zemi ve směru pohledu, nebo −1.
#[no_mangle]
pub extern "C" fn ray(id: u32, x: f64, y: f64, z: f64, a: f64, b: f64, c: f64, far: f64) -> f64 { world(id, -1.0, |w| w.ray([x, y, z], [a, b, c], far).unwrap_or(-1.0)) }
/// Vytlačí postavu ze země: [na podlaze, poloha, rychlost].
#[no_mangle]
pub extern "C" fn push_out(id: u32, x: f64, y: f64, z: f64, a: f64, b: f64, c: f64) -> *const f64 {
    state(|s| { let mut q = Body { at: [x, y, z], speed: [a, b, c] }; let on = s.worlds.get(&id).is_some_and(|w| w.push_out(&mut q)); give(s, [f64::from(u8::from(on))].into_iter().chain(q.at).chain(q.speed)) })
}

// ---------- Rostliny ----------
/// Věci ve čtverci 32 m, každá má 12 čísel. První číslo je jejich počet.
#[no_mangle]
pub extern "C" fn cell(id: u32, cx: i32, cz: i32) -> *const f64 {
    state(|s| { let list = s.worlds.get(&id).map(|w| w.cell(cx, cz)).unwrap_or_default(); give(s, std::iter::once(list.len() as f64).chain(list.into_iter().flat_map(|t| [t.kind as f64, t.ore as f64, t.at[0], t.at[1], t.at[2], t.yaw, t.size, t.tall, t.seed, t.tint[0], t.tint[1], t.tint[2]]))) })
}

// ---------- RPG ----------
fn rpg<T>(none: T, f: impl FnOnce(&mut Rpg) -> T) -> T { state(|s| s.rpg.as_mut().map_or(none, f)) }
#[no_mangle]
pub extern "C" fn rpg_new(class: u32, seed: u32) { state(|s| s.rpg = Some(Rpg::new(Class::from(class), seed))) }
#[no_mangle]
pub extern "C" fn rpg_class(class: u32) { rpg((), |g| { g.class = Class::from(class); g.hp = g.most(); }) }
/// Zaměření na dálku, viz `Rpg::far`.
#[no_mangle]
pub extern "C" fn rpg_far(on: u32) { rpg((), |g| g.far = on > 0) }
/// `place`: 0 klid, 1 volný svět, 2 dungeon
#[no_mangle]
pub extern "C" fn rpg_enter(place: u32, low: u32, high: u32, dungeon: u32, rooms: u32, seed: u32) { rpg((), |g| g.enter(match place { 1 => Place::Wild, 2 => Place::Dungeon, _ => Place::Peace }, (low, high), dungeon, rooms, seed)) }
/// Posune boj o `dt`. Vrací počet událostí a za ním události po sedmi číslech.
#[no_mangle]
pub extern "C" fn rpg_step(id: u32, dt: f64, x: f64, y: f64, z: f64, yaw: f64) -> *const f64 {
    state(|s| {
        let (Some(g), w) = (s.rpg.as_mut(), s.worlds.get(&id)) else { return std::ptr::null() };
        g.at = [x, y, z];
        if (g.act as u32) < 4 { g.yaw = yaw; }
        let is_dungeon = g.place == Place::Dungeon;
        g.step(dt, &|x, z| { let w = w?; let h = w.height(x, z); (if is_dungeon { h < 9.2 } else { h > w.planet.sea + 0.4 }).then_some(h) });
        let l: Vec<Event> = std::mem::take(&mut g.events);
        give(s, std::iter::once(l.len() as f64).chain(l.into_iter().flatten()))
    })
}
#[no_mangle]
pub extern "C" fn rpg_look(yaw: f64) { rpg((), |g| g.yaw = yaw) }
#[no_mangle]
pub extern "C" fn rpg_swing() { rpg((), Rpg::swing) }
#[no_mangle]
pub extern "C" fn rpg_cast(n: u32) -> u32 { rpg(0, |g| u32::from(g.cast(n as usize))) }
#[no_mangle]
pub extern "C" fn rpg_cycle() { rpg((), Rpg::cycle) }
#[no_mangle]
pub extern "C" fn rpg_target(id: u32) { rpg((), |g| g.target = id) }
#[no_mangle]
pub extern "C" fn rpg_dodge() -> u32 { rpg(0, |g| u32::from(g.roll_away())) }
#[no_mangle]
pub extern "C" fn rpg_rise() { rpg((), Rpg::rise) }
#[no_mangle]
pub extern "C" fn rpg_heal(part: f64) { rpg((), |g| if part < 0.0 { g.bruise(-part) } else if g.down <= 0.0 { g.hp = (g.hp + g.most() * part).min(g.most()) }) }
#[no_mangle]
pub extern "C" fn rpg_wear(n: u32) -> u32 { rpg(0, |g| u32::from(g.wear(n as usize))) }
#[no_mangle]
pub extern "C" fn rpg_strip(n: u32) -> u32 { rpg(0, |g| u32::from(g.strip(n as usize))) }
#[no_mangle]
pub extern "C" fn rpg_forge(n: u32) -> i32 { rpg(-1, |g| g.forge(n as usize)) }
/// Odebere kus z batohu a vrátí jeho cenu.
#[no_mangle]
pub extern "C" fn rpg_drop(n: u32) -> f64 { rpg(0.0, |g| if (n as usize) < g.bag.len() { g.bag.remove(n as usize).price().round() } else { 0.0 }) }
#[no_mangle]
pub extern "C" fn rpg_learn(xp: f64) { rpg((), |g| g.learn(xp)) }
#[no_mangle]
pub extern "C" fn rpg_gain(slot: u32, rarity: u32, level: u32, seed: u32) -> u32 { rpg(0, |g| u32::from(g.gain(Item { slot: slot as u8, rarity: rarity as u8, plus: 0, level: level as u16, seed: seed as u16, source: 0 }))) }
/// Přidá do batohu kus z databáze předmětů, bez hlášení o kořisti. 0 = batoh je plný nebo hrdina není.
#[no_mangle]
pub extern "C" fn rpg_add(slot: u32, rarity: u32, level: u32, seed: u32, source: u32, plus: u32) -> u32 { rpg(0, |g| if g.bag.len() >= g.room || slot as usize >= SLOTS { 0 } else { g.bag.push(Item { slot: slot as u8, rarity: rarity.min(5) as u8, plus: plus.min(9) as u8, level: level.clamp(1, 120) as u16, seed: seed as u16, source: source as u16 }); 1 }) }
/// Kolik kusů se vejde do výbavy.
#[no_mangle]
pub extern "C" fn rpg_room(n: u32) { rpg((), |g| g.room = (n as usize).clamp(1, crate::rpg::BAG_TOP)) }
/// Zkušební režim: nesmrtelnost a další, viz Rpg::cheat.
#[no_mangle]
pub extern "C" fn rpg_cheat(bits: u32) { rpg((), |g| g.cheat = bits) }
#[no_mangle]
pub extern "C" fn rpg_call(kind: u32, level: u32, rank: u32, x: f64, y: f64, z: f64) -> u32 { rpg(0, |g| u32::from(g.call(kind, level, rank, [x, y, z]))) }
#[no_mangle]
pub extern "C" fn rpg_kill(id: u32) -> u32 { rpg(0, |g| u32::from(g.kill(id))) }
#[no_mangle]
pub extern "C" fn rpg_clear() { rpg((), Rpg::clear) }
#[no_mangle]
pub extern "C" fn rpg_level(n: u32) { rpg((), |g| g.set_level(n)) }
/// Lektvar: 0 síla, 1 rychlost, 2 odolnost, 3 energie.
#[no_mangle]
pub extern "C" fn rpg_drink(kind: u32, power: f64, seconds: f64) { rpg((), |g| g.drink(kind as usize, power, seconds)) }
/// Hrdina (28 čísel), pak počet nepřátel a po 13 číslech, počet spolubojovníků a po 10 číslech.
#[no_mangle]
pub extern "C" fn rpg_view() -> *const f64 {
    state(|s| {
        let Some(g) = s.rpg.as_ref() else { return std::ptr::null() };
        let t = g.gear();
        let mut v = vec![f64::from(g.class as u32), f64::from(g.level), g.xp, need(g.level), g.hp, g.most(), g.energy, g.dodge, f64::from(g.act as u32), g.time, f64::from(g.target), g.guard, g.shield, g.down, f64::from(g.cleared), g.attack(), t.armor, 0.06 + t.crit, t.haste, t.mend];
        v.extend(g.waits);
        v.extend([g.place as u32 as f64, g.yaw, f64::from(g.rooms)]);
        v.push(g.mobs.len() as f64);
        for m in &g.mobs { v.extend([f64::from(m.id), f64::from(m.kind), f64::from(m.level), f64::from(m.rank), m.at[0], m.at[1], m.at[2], m.yaw, m.hp, m.max, f64::from(m.act as u32), m.time, m.dead]); }
        v.push(g.allies.len() as f64);
        for a in &g.allies { v.extend([f64::from(a.class as u32), a.at[0], a.at[1], a.at[2], a.yaw, a.hp, a.max, f64::from(a.act as u32), a.time, a.down]); }
        give(s, v)
    })
}
/// Osm míst na postavě a batoh, každý kus 14 čísel. Prázdné místo má slot −1. První číslo je počet kusů.
#[no_mangle]
pub extern "C" fn rpg_items() -> *const f64 {
    state(|s| {
        let Some(g) = s.rpg.as_ref() else { return std::ptr::null() };
        let one = |i: &Option<Item>| match i { Some(i) => { let t = i.stats(); [f64::from(i.slot), f64::from(i.rarity), f64::from(i.plus), f64::from(i.level), f64::from(i.seed), f64::from(i.source), t.attack, t.health, t.armor, t.crit, t.haste, t.mend, i.score(), i.price().round()] } None => { let mut e = [0.0; 14]; e[0] = -1.0; e } };
        let mut v = vec![(SLOTS + g.bag.len()) as f64];
        for i in &g.worn { v.extend(one(i)); }
        for i in &g.bag { v.extend(one(&Some(*i))); }
        give(s, v)
    })
}
#[no_mangle]
pub extern "C" fn rpg_save() -> *const f64 { state(|s| { let Some(g) = s.rpg.as_ref() else { return std::ptr::null() }; let v = g.save(); give(s, std::iter::once(v.len() as f64).chain(v)) }) }
/// Kam má stránka zapsat uložená čísla.
#[no_mangle]
pub extern "C" fn rpg_page(n: usize) -> *mut f64 { state(|s| { s.page = vec![0.0; n.min(4000)]; s.page.as_mut_ptr() }) }
#[no_mangle]
pub extern "C" fn rpg_load(seed: u32) -> u32 { state(|s| { match Rpg::load(&s.page, seed) { Some(g) => { s.rpg = Some(g); 1 } None => 0 } }) }