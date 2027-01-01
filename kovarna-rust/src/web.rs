//! Most do webové verze. Stránka volá tyhle funkce a výsledky čte přímo z paměti modulu.
//! Každý svět má číslo, které dostane při založení.
use crate::flora::Plant;
use crate::terrain::{Planet, World};
use crate::voxel::{Body, CUBE};
use std::cell::RefCell;
use std::collections::HashMap;

const SETUP: usize = 256;
#[derive(Default)]
struct State { worlds: HashMap<u32, World>, last: u32, setup: Vec<f64>, mesh: Vec<f32>, range: [f32; 2], out: Vec<f64> }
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