//! Pravidla RPG: povolání, souboje, nepřátelé, výbava, dungeony a spolubojovníci. Nic tu nekreslí.
//! Stránka posílá polohu hrdiny a stisknuté klávesy, zpět čte stav a seznam událostí.
use crate::noise::{hash_of, Random};
use std::f64::consts::TAU;

pub const TOP_LEVEL: u32 = 99;
/// Zbraň, druhá ruka, helma, hruď, kalhoty, boty, prsten, náhrdelník, nárameníky, rukavice, opasek, náramky.
pub const SLOTS: usize = 12;
/// Místa, kde je zbroj vidět na postavě.
pub const ARMOR_SLOTS: [usize; 8] = [2, 3, 4, 5, 8, 9, 10, 11];
pub const BAG: usize = 60;
/// Víc míst ve výbavě nedají ani největší vaky.
pub const BAG_TOP: usize = 300;
const CAMP: f64 = 62.0;
/// Rozteč místností dungeonu a jejich poloměr.
pub const ROOM_STEP: f64 = 46.0;
pub const ROOM_SIZE: f64 = 17.0;

#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Class { Tank, Dps, Heal }
impl Class { pub fn from(n: u32) -> Self { match n { 0 => Class::Tank, 2 => Class::Heal, _ => Class::Dps } } }

/// Kus výbavy. Vlastnosti se dopočítají, ukládá se jen tohle.
#[derive(Clone, Copy, PartialEq, Debug, Default)]
pub struct Item { pub slot: u8, pub rarity: u8, pub plus: u8, pub level: u16, pub seed: u16, /** Číslo dungeonu, nula = z volného světa, od 1000 předmět z databáze hry. */ pub source: u16 }
#[derive(Clone, Copy, Default, Debug, PartialEq)]
pub struct Stats { pub attack: f64, pub health: f64, pub armor: f64, pub crit: f64, pub haste: f64, pub mend: f64 }
impl Item {
    pub fn stats(&self) -> Stats {
        // zbraň, štít, helma, hruď, nohy, boty, prsten, náhrdelník
        const ATTACK: [f64; SLOTS] = [1.5, 0.15, 0.0, 0.0, 0.0, 0.0, 0.45, 0.35, 0.0, 0.0, 0.0, 0.0];
        const HEALTH: [f64; SLOTS] = [0.0, 2.6, 2.5, 4.2, 3.2, 2.0, 1.0, 1.6, 1.6, 1.1, 0.9, 0.4];
        const ARMOR: [f64; SLOTS] = [0.0, 1.3, 0.6, 1.1, 0.8, 0.5, 0.0, 0.0, 0.45, 0.3, 0.2, 0.15];
        let (s, extra) = (self.slot as usize % SLOTS, if (1..1000).contains(&self.source) { 1.12 } else { 1.0 });
        let v = (4.0 + 1.1 * f64::from(self.level)) * (1.0 + 0.16 * f64::from(self.rarity)) * (1.0 + 0.07 * f64::from(self.plus)) * extra;
        let second = f64::from(self.rarity) * 0.012 + f64::from(self.plus) * 0.002;
        let mut t = Stats { attack: v * ATTACK[s], health: v * HEALTH[s], armor: v * ARMOR[s], ..Stats::default() };
        match self.seed % 3 { 0 => t.crit = second, 1 => t.haste = second, _ => t.mend = second * 1.5 }
        t
    }
    /// Jedno číslo na porovnání dvou kusů.
    pub fn score(&self) -> f64 { let s = self.stats(); s.attack * 4.0 + s.health + s.armor * 2.0 + (s.crit + s.haste + s.mend) * 300.0 }
    pub fn price(&self) -> f64 { (6.0 + f64::from(self.level) * 2.2) * (1.0 + f64::from(self.rarity)).powf(1.5) * (1.0 + 0.3 * f64::from(self.plus)) }
}
/// Zkušenosti na další úroveň.
pub fn need(level: u32) -> f64 { (70.0 * f64::from(level).powf(1.72) + 60.0).round() }

/// Dovednost: pauza, cena energie, síla, dosah, poloměr.
pub struct Skill { pub wait: f64, pub cost: f64, pub power: f64, pub reach: f64, pub wide: f64 }
const fn skill(wait: f64, cost: f64, power: f64, reach: f64, wide: f64) -> Skill { Skill { wait, cost, power, reach, wide } }
pub const SKILLS: [[Skill; 5]; 3] = [
    [skill(5.0, 15.0, 1.9, 4.0, 0.0), skill(9.0, 10.0, 0.5, 0.0, 14.0), skill(16.0, 25.0, 0.0, 0.0, 0.0), skill(8.0, 25.0, 1.6, 0.0, 7.0), skill(70.0, 0.0, 0.4, 0.0, 0.0)],
    [skill(4.0, 15.0, 2.2, 4.0, 0.0), skill(9.0, 15.0, 1.8, 16.0, 0.0), skill(7.0, 25.0, 1.7, 0.0, 6.5), skill(10.0, 20.0, 3.4, 4.5, 0.0), skill(60.0, 0.0, 9.0, 5.0, 0.0)],
    [skill(3.0, 10.0, 2.1, 26.0, 0.0), skill(3.5, 20.0, 2.6, 30.0, 0.0), skill(12.0, 30.0, 2.8, 0.0, 14.0), skill(14.0, 25.0, 2.6, 0.0, 30.0), skill(75.0, 0.0, 7.0, 0.0, 40.0)],
];

/// Co se má ukázat: druh a šest čísel.
pub type Event = [f64; 7];
pub mod event {
    pub const DAMAGE: f64 = 1.0; // x y z kolik druh(0 rána, 1 kritická, 2 do hrdiny, 3 léčení) cíl
    pub const LOOT: f64 = 2.0; // místo v batohu
    pub const GAIN: f64 = 3.0; // zkušenosti, zlato, úroveň nepřítele, hodnost, druh
    pub const LEVEL: f64 = 4.0;
    pub const DIED: f64 = 5.0;
    pub const WARN: f64 = 6.0; // x y z poloměr čas
    pub const DONE: f64 = 7.0; // číslo dungeonu, vteřiny
    pub const SKILL: f64 = 8.0; // dovednost, x y z, cíl
    pub const DASH: f64 = 9.0; // x z cíle
    pub const ROOM: f64 = 10.0; // kolik místností je hotových
    pub const BOLT: f64 = 11.0; // odkud x y z kam x y z
}
/// Pohyby, pořadí zná i stránka.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Move { Idle, Walk, Run, Ready, Slash, Chop, Cast, Block, Hit, Die }

#[derive(Clone, Debug)]
pub struct Mob {
    pub id: u32, pub kind: u32, pub level: u32, /** 0 běžný, 1 elitní, 2 boss */ pub rank: u32,
    pub at: [f64; 3], pub yaw: f64, pub hp: f64, pub max: f64, pub act: Move, pub time: f64,
    home: [f64; 2], camp: u32, wait: f64, threat: [f64; 3], strike: Option<(f64, usize)>, stun: f64, bleed: (f64, f64), slam: f64, slam_at: Option<([f64; 3], f64)>, wander: (f64, f64), pub dead: f64, is_awake: bool,
}
#[derive(Clone, Debug)]
pub struct Ally { pub class: Class, pub at: [f64; 3], pub yaw: f64, pub hp: f64, pub max: f64, pub act: Move, pub time: f64, wait: f64, big: f64, pub down: f64, guard: f64 }
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Place { Peace, Wild, Dungeon }

pub struct Rpg {
    pub class: Class, pub level: u32, pub xp: f64, pub hp: f64, pub energy: f64, pub dodge: f64, pub worn: [Option<Item>; SLOTS], pub bag: Vec<Item>,
    pub at: [f64; 3], pub yaw: f64, pub act: Move, pub time: f64, pub waits: [f64; 5], pub target: u32, pub mobs: Vec<Mob>, pub allies: Vec<Ally>, pub events: Vec<Event>,
    pub place: Place, pub range: (u32, u32), pub dungeon: u32, pub rooms: u32, pub cleared: u32, pub guard: f64, pub shield: f64, regen: (f64, f64), immune: f64, attack_wait: f64, combo: u32, fight: f64, clock: f64, pub down: f64,
    random: Random, next: u32, seed: i32, empty: Vec<(u32, f64)>, is_done: bool,
    /// Útočník na dálku: lučištník a kouzelníci. Dosáhne dál, ale rány má o něco slabší.
    pub far: bool,
    /// Lektvary: síla, rychlost a odolnost. Kolik vteřin ještě působí a o jakou část pomáhají.
    pub boosts: [(f64, f64); 3],
    /// Kolik kusů se vejde do výbavy, 60 a co přidají vaky.
    pub room: usize,
    /// Zkušební režim: 1 nesmrtelnost, 2 každá rána zabíjí, 4 dovednosti bez čekání, 8 nepřátelé stojí. Neukládá se.
    pub cheat: u32,
    doomed: Vec<u32>,
}
fn flat(a: [f64; 3], b: [f64; 3]) -> f64 { (a[0] - b[0]).hypot(a[2] - b[2]) }
fn face(from: [f64; 3], to: [f64; 3]) -> f64 { (from[0] - to[0]).atan2(from[2] - to[2]) }

impl Rpg {
    pub fn new(class: Class, seed: u32) -> Self {
        let mut g = Rpg { class, level: 1, xp: 0.0, hp: 1.0, energy: 100.0, dodge: 2.0, worn: [None; SLOTS], bag: vec![], at: [0.0; 3], yaw: 0.0, act: Move::Idle, time: 0.0, waits: [0.0; 5], target: 0, mobs: vec![], allies: vec![], events: vec![], place: Place::Peace, range: (1, 2), dungeon: 0, rooms: 0, cleared: 0, guard: 0.0, shield: 0.0, regen: (0.0, 0.0), immune: 0.0, attack_wait: 0.0, combo: 0, fight: 0.0, clock: 0.0, down: 0.0, random: Random::new(seed), next: 1, seed: seed as i32, empty: vec![], is_done: false, far: false, boosts: [(0.0, 0.0); 3], room: BAG, cheat: 0, doomed: vec![] };
        g.worn[0] = Some(Item { slot: 0, level: 1, ..Item::default() });
        for s in ARMOR_SLOTS { g.worn[s] = Some(Item { slot: s as u8, level: 1, ..Item::default() }); }
        g.hp = g.most();
        g
    }
    fn roll(&mut self) -> f64 { self.random.next() }
    pub fn gear(&self) -> Stats { let mut t = Stats::default(); for s in self.worn.iter().flatten().map(Item::stats) { t.attack += s.attack; t.health += s.health; t.armor += s.armor; t.crit += s.crit; t.haste += s.haste; t.mend += s.mend; } t.haste += self.boost(1); t }
    fn boost(&self, n: usize) -> f64 { if self.boosts[n].0 > 0.0 { self.boosts[n].1 } else { 0.0 } }
    /// Vypije lektvar: 0 síla, 1 rychlost, 2 odolnost, 3 hned doplní energii.
    pub fn drink(&mut self, kind: usize, power: f64, seconds: f64) { if !power.is_finite() || !seconds.is_finite() { return; } if kind == 3 { self.energy = (self.energy + power.max(0.0)).min(100.0); } else if let Some(b) = self.boosts.get_mut(kind) { *b = (seconds.max(0.0), power.clamp(0.0, 0.5)); } }
    /// Největší zdraví.
    pub fn most(&self) -> f64 { let k = match self.class { Class::Tank => 1.45, Class::Dps => 1.0, Class::Heal => 0.95 }; ((110.0 + 20.0 * f64::from(self.level) + self.gear().health) * k).round() }
    pub fn attack(&self) -> f64 { let k = match self.class { Class::Tank => 0.78, Class::Dps => 1.3, Class::Heal => 0.9 }; (9.0 + 3.0 * f64::from(self.level) + self.gear().attack) * k * (1.0 + self.boost(0)) }
    fn cut(&self, hit: f64, level: u32) -> f64 { let a = self.gear().armor * if self.class == Class::Tank { 1.5 } else { 1.0 }; let keep = 1.0 - (a / (a + 60.0 + 9.0 * f64::from(level))).min(0.75); hit * keep * if self.guard > 0.0 { 0.4 } else { 1.0 } * (1.0 - self.boost(2)) }

    // ---------- Místa ----------
    /// Hrdina vstoupil na mapu. `rooms` je počet místností dungeonu.
    pub fn enter(&mut self, place: Place, range: (u32, u32), dungeon: u32, rooms: u32, seed: u32) {
        self.place = place; self.range = range; self.dungeon = dungeon; self.rooms = rooms; self.cleared = 0; self.is_done = false; self.seed = seed as i32;
        self.mobs.clear(); self.allies.clear(); self.events.clear(); self.empty.clear(); self.target = 0; self.clock = 0.0; self.down = 0.0; self.hp = self.most(); self.energy = 100.0; self.waits = [0.0; 5];
        if place != Place::Dungeon { return; }
        for class in [Class::Tank, Class::Heal, Class::Dps].into_iter().filter(|c| *c != self.class).take(2) {
            let max = (180.0 + 52.0 * f64::from(range.0)) * if class == Class::Tank { 2.0 } else { 1.1 };
            self.allies.push(Ally { class, at: [if self.allies.is_empty() { -2.0 } else { 2.0 }, 8.0, 4.0], yaw: 0.0, hp: max, max, act: Move::Idle, time: 0.0, wait: 0.0, big: 4.0, down: 0.0, guard: 0.0 });
        }
        for room in 1..rooms {
            let (z, is_last) = (-f64::from(room) * ROOM_STEP, room + 1 == rooms);
            let count = if is_last { 1 } else { 3 + room % 3 };
            for i in 0..count {
                let (a, d) = (f64::from(i) / f64::from(count) * TAU + self.roll(), if is_last { 0.0 } else { 5.0 + self.roll() * 5.0 });
                let (kind, rank) = (if is_last { 12 + dungeon % 4 } else { 10 + (room + i) % 2 }, if is_last { 2 } else { u32::from(i == 0 && room % 2 == 0) });
                let level = range.0 + (range.1 - range.0) * room / rooms;
                self.spawn(kind, level, rank, [a.cos() * d, 8.0, z + a.sin() * d], room);
            }
        }
    }
    fn spawn(&mut self, kind: u32, level: u32, rank: u32, at: [f64; 3], camp: u32) {
        let l = f64::from(level);
        let max = ((36.0 + 27.0 * l) * [1.0, 4.2, if self.place == Place::Dungeon { 46.0 } else { 14.0 }][rank as usize]).round();
        let (yaw, wait) = (self.roll() * TAU, self.roll() * 4.0);
        self.mobs.push(Mob { id: self.next, kind, level, rank, at, yaw, hp: max, max, act: Move::Idle, time: 0.0, home: [at[0], at[2]], camp, wait: 0.5, threat: [0.0; 3], strike: None, stun: 0.0, bleed: (0.0, 0.0), slam: 7.0, slam_at: None, wander: (wait, yaw), dead: 0.0, is_awake: false });
        self.next += 1;
    }
    /// Zkušební režim: přivolá nepřítele. Každý je sám za sebe, dungeon kvůli němu nepokročí.
    pub fn call(&mut self, kind: u32, level: u32, rank: u32, at: [f64; 3]) -> bool {
        if self.place == Place::Peace || self.mobs.len() >= 120 || !at.iter().all(|v| v.is_finite()) { return false; }
        let camp = 3_000_000_000 + self.next; self.spawn(kind.min(15), level.clamp(1, 120), rank.min(2), at, camp); true
    }
    /// Zkušební režim: odstraní všechny nepřátele bez odměny. Tábory se zase zaplní samy.
    pub fn clear(&mut self) { if self.place == Place::Wild { self.mobs.clear(); self.target = 0; } }
    /// Zkušební režim: zabije nepřítele i s odměnou, jako by ho porazil hrdina. Stane se to v dalším kroku, aby se neztratila hlášení.
    pub fn kill(&mut self, id: u32) -> bool { if self.find(id).is_none() { return false; } self.doomed.push(id); true }
    pub fn set_level(&mut self, n: u32) { self.level = n.clamp(1, TOP_LEVEL); self.xp = 0.0; self.hp = self.most(); self.energy = 100.0; }
    /// Tábory nepřátel v okolí. Vyčištěný tábor se po minutě a půl zase zaplní.
    fn camps(&mut self, land: &dyn Fn(f64, f64) -> Option<f64>) {
        let (cx, cz) = ((self.at[0] / CAMP).round() as i32, (self.at[2] / CAMP).round() as i32);
        let now = self.clock;
        self.empty.retain(|e| now - e.1 < 90.0);
        let here = self.at;
        self.mobs.retain(|m| m.dead < 2.6 && (flat(m.at, here) < 210.0 || m.is_awake));
        for dz in -2..=2i32 { for dx in -2..=2i32 {
            let (x, z) = (cx + dx, cz + dz);
            let h = hash_of(x, z, self.seed.wrapping_add(77));
            if h % 100 > 62 || self.empty.iter().any(|e| e.0 == h) || self.mobs.iter().any(|m| m.camp == h) { continue; }
            let at = [(f64::from(x) + f64::from(h >> 8 & 255) / 640.0 - 0.2) * CAMP, (f64::from(z) + f64::from(h >> 16 & 255) / 640.0 - 0.2) * CAMP];
            let d = (at[0] - here[0]).hypot(at[1] - here[2]);
            if !(38.0..165.0).contains(&d) || at[0].hypot(at[1]) < 90.0 { continue; }
            // čím dál od příletu, tím vyšší úroveň
            let far = ((at[0].hypot(at[1]) - 90.0) / 900.0).min(1.0);
            let level = self.range.0 + (f64::from(self.range.1 - self.range.0) * far).round() as u32;
            let (kind, is_hard, count) = (h / 7 % 8, h / 11 % 9 == 0, 2 + h / 13 % 3);
            for i in 0..if is_hard { 1 } else { count } {
                let a = f64::from(i) * 2.4 + f64::from(h % 7);
                let (x, z) = (at[0] + a.cos() * 4.5, at[1] + a.sin() * 4.5);
                if let Some(y) = land(x, z) { self.spawn(kind, level, u32::from(is_hard), [x, y, z], h); }
            }
        } }
    }

    // ---------- Boj ----------
    fn say(&mut self, kind: f64, v: [f64; 6]) { if self.events.len() < 200 { self.events.push([kind, v[0], v[1], v[2], v[3], v[4], v[5]]); } }
    /// Rána nepříteli. `who` je 0 hrdina, 1 a 2 spolubojovníci.
    fn strike(&mut self, i: usize, amount: f64, who: usize, is_crit: bool, threat: f64) {
        let kills = who == 0 && self.cheat & 2 != 0;
        let m = &mut self.mobs[i];
        if m.dead > 0.0 { return; }
        let hit = if kills { m.hp.max(1.0) } else { amount.round().max(1.0) };
        m.hp -= hit; m.threat[who] += hit * threat; m.is_awake = true;
        let (at, tall, id, camp, rank) = (m.at, if m.rank == 2 { 4.0 } else { 1.9 }, m.id, m.camp, m.rank);
        if m.hp <= 0.0 { m.hp = 0.0; m.dead = 0.01; m.act = Move::Die; m.time = 0.0; m.strike = None; m.slam_at = None; }
        else if rank < 2 && m.strike.is_none() && is_crit { m.act = Move::Hit; m.time = 0.0; }
        let is_dead = m.dead > 0.0;
        for q in &mut self.mobs { if q.camp == camp && q.dead == 0.0 && flat(q.at, at) < 16.0 { q.is_awake = true; if q.threat == [0.0; 3] { q.threat[who] = 1.0; } } }
        if who == 0 { self.fight = 5.0; self.say(event::DAMAGE, [at[0], at[1] + tall, at[2], hit, f64::from(u8::from(is_crit)), f64::from(id)]); }
        if is_dead { self.reward(i); }
    }
    fn reward(&mut self, i: usize) {
        let m = self.mobs[i].clone();
        let (l, rank) = (f64::from(m.level), m.rank as usize);
        let gap = f64::from(self.level) - l;
        let worth = if gap > 8.0 { (1.0 - (gap - 8.0) * 0.12).max(0.05) } else { 1.0 + (-gap).clamp(0.0, 5.0) * 0.06 };
        let xp = ((9.0 + 5.2 * l) * [1.0, 5.0, 26.0][rank] * worth).round();
        let gold = ((1.0 + 0.55 * l) * [1.0, 5.0, 40.0][rank] * (0.7 + self.roll() * 0.6)).round();
        self.say(event::GAIN, [xp, gold, l, f64::from(m.rank), f64::from(m.kind), 0.0]);
        if self.target == m.id { self.target = 0; }
        let (chance, count) = ([0.16, 0.75, 1.0][rank], [1, 1, 3][rank]);
        for _ in 0..count { if self.roll() < chance { let low = [0, 1, 2][rank]; self.drop_item(m.level, low); } }
        if m.rank == 0 || self.place == Place::Dungeon { /* tábor hlídá poslední mrtvý */ }
        if self.place == Place::Wild && !self.mobs.iter().any(|q| q.camp == m.camp && q.dead == 0.0) { self.empty.push((m.camp, self.clock)); }
        self.learn(xp);
        if self.place == Place::Dungeon && m.camp < self.rooms && !self.mobs.iter().any(|q| q.camp == m.camp && q.dead == 0.0) {
            self.cleared = self.cleared.max(m.camp);
            self.say(event::ROOM, [f64::from(self.cleared), 0.0, 0.0, 0.0, 0.0, 0.0]);
            if m.camp + 1 == self.rooms && !self.is_done { self.is_done = true; self.say(event::DONE, [f64::from(self.dungeon), self.clock, 0.0, 0.0, 0.0, 0.0]); }
        }
    }
    /// Spadne náhodný kus. Z dungeonu má jeho číslo, tedy i vlastní jméno a vyšší sílu.
    fn drop_item(&mut self, level: u32, low: u8) {
        let r = self.roll();
        let up = if r < 0.003 { 5 } else if r < 0.02 { 4 } else if r < 0.08 { 3 } else if r < 0.24 { 2 } else if r < 0.58 { 1 } else { 0 };
        let item = Item { slot: (self.roll() * SLOTS as f64) as u8, rarity: up.max(low), plus: 0, level: level as u16, seed: (self.roll() * 65535.0) as u16, source: if self.place == Place::Dungeon { self.dungeon as u16 } else { 0 } };
        self.gain(item);
    }
    pub fn gain(&mut self, item: Item) -> bool { if self.bag.len() >= self.room { self.say(event::LOOT, [-1.0, 0.0, 0.0, 0.0, 0.0, 0.0]); return false; } self.bag.push(item); let n = self.bag.len() as f64 - 1.0; self.say(event::LOOT, [n, 0.0, 0.0, 0.0, 0.0, 0.0]); true }
    pub fn learn(&mut self, xp: f64) {
        self.xp += xp;
        while self.level < TOP_LEVEL && self.xp >= need(self.level) { self.xp -= need(self.level); self.level += 1; self.hp = self.most(); self.energy = 100.0; let l = f64::from(self.level); self.say(event::LEVEL, [l, 0.0, 0.0, 0.0, 0.0, 0.0]); }
        if self.level >= TOP_LEVEL { self.xp = 0.0; }
    }
    /// Zraní hrdinu (0) nebo spolubojovníka (1, 2).
    fn wound(&mut self, who: usize, amount: f64, level: u32) {
        if who == 0 {
            if self.down > 0.0 || self.immune > 0.0 || self.cheat & 1 != 0 { let a = self.at; self.say(event::DAMAGE, [a[0], a[1] + 2.0, a[2], 0.0, 2.0, 0.0]); return; }
            let mut hit = self.cut(amount, level).round();
            let soak = hit.min(self.shield); self.shield -= soak; hit -= soak;
            self.hp -= hit; self.fight = 5.0;
            let a = self.at; self.say(event::DAMAGE, [a[0], a[1] + 2.0, a[2], hit, 2.0, 0.0]);
            if self.hp <= 0.0 { self.hp = 0.0; self.down = 0.01; self.act = Move::Die; self.time = 0.0; self.target = 0; self.say(event::DIED, [0.0; 6]); }
            return;
        }
        let Some(a) = self.allies.get_mut(who - 1) else { return };
        if a.down > 0.0 { return; }
        a.hp -= amount * if a.class == Class::Tank { if a.guard > 0.0 { 0.25 } else { 0.5 } } else { 0.8 };
        if a.hp <= 0.0 { a.hp = 0.0; a.down = 12.0; a.act = Move::Die; a.time = 0.0; }
    }
    /// Zranění od pádu, lávy nebo mrazu, podíl z největšího zdraví.
    pub fn bruise(&mut self, part: f64) { if self.down > 0.0 || self.cheat & 1 != 0 { return; } self.hp -= self.most() * part; if self.hp <= 0.0 { self.hp = 0.0; self.down = 0.01; self.act = Move::Die; self.time = 0.0; self.say(event::DIED, [0.0; 6]); } }
    fn mend(&mut self, who: usize, amount: f64) {
        let (at, real) = if who == 0 { if self.down > 0.0 { return; } let was = self.hp; self.hp = (self.hp + amount).min(self.most()); (self.at, self.hp - was) } else { let Some(a) = self.allies.get_mut(who - 1) else { return }; if a.down > 0.0 { return; } let was = a.hp; a.hp = (a.hp + amount).min(a.max); (a.at, a.hp - was) };
        if real >= 1.0 { self.say(event::DAMAGE, [at[0], at[1] + 2.0, at[2], real.round(), 3.0, who as f64]); }
    }
    fn find(&self, id: u32) -> Option<usize> { self.mobs.iter().position(|m| m.id == id && m.dead == 0.0) }
    /// Nejbližší nepřítel před hrdinou.
    fn ahead(&self, reach: f64, width: f64) -> Option<usize> {
        let look = [-self.yaw.sin(), -self.yaw.cos()];
        let score = |m: &Mob| { let (x, z) = (m.at[0] - self.at[0], m.at[2] - self.at[2]); let d = x.hypot(z); let size = if m.rank == 2 { 2.2 } else { 0.6 }; let c = if d < 0.1 { 1.0 } else { (x * look[0] + z * look[1]) / d }; (d - size < reach && (c > width || d < 1.6) && (m.at[1] - self.at[1]).abs() < 5.0).then_some(d * (1.6 - c)) };
        self.mobs.iter().enumerate().filter(|(_, m)| m.dead == 0.0).filter_map(|(i, m)| score(m).map(|s| (i, s))).min_by(|a, b| a.1.total_cmp(&b.1)).map(|a| a.0)
    }
    /// Zaměří dalšího nepřítele.
    pub fn cycle(&mut self) {
        let look = [-self.yaw.sin(), -self.yaw.cos()];
        let mut l: Vec<(f64, u32)> = self.mobs.iter().filter(|m| m.dead == 0.0 && flat(m.at, self.at) < 45.0).filter(|m| (m.at[0] - self.at[0]) * look[0] + (m.at[2] - self.at[2]) * look[1] > -2.0).map(|m| (flat(m.at, self.at), m.id)).collect();
        l.sort_by(|a, b| a.0.total_cmp(&b.0));
        let next = l.iter().position(|q| q.1 == self.target).map_or(0, |i| (i + 1) % l.len());
        self.target = l.get(next).map_or(0, |q| q.1);
    }
    fn aimed(&self, reach: f64) -> Option<usize> { self.find(self.target).filter(|&i| flat(self.mobs[i].at, self.at) < reach + if self.mobs[i].rank == 2 { 2.2 } else { 0.6 }).or_else(|| self.ahead(reach, 0.2)) }
    fn power(&mut self, k: f64) -> (f64, bool) { let (a, c) = (self.attack(), 0.06 + self.gear().crit); let is_crit = self.roll() < c; (a * k * (0.92 + self.roll() * 0.16) * if is_crit { 1.9 } else { 1.0 }, is_crit) }
    fn threat(&self) -> f64 { if self.class == Class::Tank { 4.0 } else { 1.0 } }

    fn is_far(&self) -> bool { self.class == Class::Heal || (self.far && self.class == Class::Dps) }
    /// Základní útok. Třetí rána v řadě je silnější.
    pub fn swing(&mut self) {
        if self.attack_wait > 0.0 || self.down > 0.0 { return; }
        let haste = 1.0 + self.gear().haste;
        self.combo = (self.combo + 1) % 3;
        let is_far = self.is_far();
        self.attack_wait = if is_far { 0.85 } else if self.class == Class::Tank { 0.8 } else { 0.55 } / haste;
        self.act = if is_far { Move::Cast } else if self.combo == 0 { Move::Chop } else { Move::Slash }; self.time = 0.0;
        let base = if is_far { 0.95 } else if self.class == Class::Tank { 0.95 } else { 0.72 } * if self.combo == 0 { 1.5 } else { 1.0 };
        let Some(i) = self.aimed(if is_far { 26.0 } else { 3.1 }) else { return };
        let (to, id) = (self.mobs[i].at, self.mobs[i].id);
        self.yaw = face(self.at, to); if self.target == 0 { self.target = id; }
        let a = self.at;
        if is_far { self.say(event::BOLT, [a[0], a[1] + 1.5, a[2], to[0], to[1] + 1.0, to[2]]); }
        let (hit, c) = self.power(base); let t = self.threat(); self.strike(i, hit, 0, c, t);
        self.energy = (self.energy + 4.0).min(100.0);
    }
    /// Použije dovednost 0 až 4. @returns jestli se povedla
    pub fn cast(&mut self, n: usize) -> bool {
        if n > 4 || self.down > 0.0 || self.waits[n] > 0.0 || self.place == Place::Peace { return false; }
        let s = &SKILLS[self.class as usize][n];
        let shot = self.far && self.class == Class::Dps;
        if self.energy < s.cost { return false; }
        // střelci míří na dálku i dovednostmi, plošná rána dopadne kolem cíle
        let (power, reach, wide, wait, cost) = if shot { (s.power * 0.85, 26.0, s.wide, s.wait, s.cost) } else { (s.power, s.reach, s.wide, s.wait, s.cost) };
        let target = if reach > 0.0 && !(self.class == Class::Heal && n == 1) { match self.aimed(reach) { Some(i) => Some(i), None => return false } } else { None };
        let (here, t) = (self.at, self.threat());
        let to = target.map_or(here, |i| self.mobs[i].at);
        if let Some(i) = target { self.yaw = face(here, to); self.target = self.mobs[i].id; }
        self.energy -= cost; self.waits[n] = wait / (1.0 + self.gear().haste);
        self.say(event::SKILL, [f64::from(self.class as u32) * 5.0 + n as f64, here[0], here[1], here[2], to[0], to[2]]);
        self.act = if shot { Move::Cast } else { match (self.class, n) { (Class::Tank, 2) => Move::Block, (Class::Tank, 3) | (Class::Dps, 3) => Move::Chop, (Class::Heal, _) | (Class::Tank, 1 | 4) => Move::Cast, _ => Move::Slash } }; self.time = 0.0;
        let heal = self.attack() * (1.0 + self.gear().mend);
        let near: Vec<usize> = if wide > 0.0 { (0..self.mobs.len()).filter(|&i| self.mobs[i].dead == 0.0 && flat(self.mobs[i].at, if shot { to } else { here }) < wide + if self.mobs[i].rank == 2 { 2.2 } else { 0.5 }).collect() } else { vec![] };
        match (self.class, n) {
            (Class::Tank, 1) => for i in near { let top = self.mobs[i].threat.iter().fold(0.0, |a: f64, b| a.max(*b)); self.mobs[i].threat[0] = top * 1.3 + 50.0; let (h, c) = self.power(power); self.strike(i, h, 0, c, t); },
            (Class::Tank, 2) => self.guard = 6.0,
            (Class::Tank, 4) => { self.guard = 8.0; self.immune = 2.5; let h = self.most() * power; self.mend(0, h); }
            (Class::Tank, 3) | (Class::Dps, 2) => { if shot { self.say(event::BOLT, [here[0], here[1] + 1.6, here[2], to[0], to[1] + 1.0, to[2]]); } for i in near { let (h, c) = self.power(power); self.strike(i, h, 0, c, t); if self.class == Class::Tank && self.mobs[i].rank < 2 { self.mobs[i].stun = 1.5; } } },
            (Class::Heal, 1) => { let who = (0..=self.allies.len()).filter(|&w| w == 0 || self.allies[w - 1].down <= 0.0).min_by(|&a, &b| self.part(a).total_cmp(&self.part(b))).unwrap_or(0); self.mend(who, heal * power); }
            (Class::Heal, 2) => { self.regen = (8.0, heal * power / 8.0); }
            (Class::Heal, 3) => { self.shield = heal * power; for a in &mut self.allies { a.guard = 6.0; } }
            (Class::Heal, 4) => { for w in 0..=self.allies.len() { if w > 0 && self.allies[w - 1].down > 0.0 { self.allies[w - 1].down = 0.0; self.allies[w - 1].hp = 1.0; } self.mend(w, heal * power); } }
            _ => if let Some(i) = target {
                if (self.class, n) == (Class::Dps, 1) && !shot { self.immune = 0.35; self.say(event::DASH, [to[0], to[2], 0.0, 0.0, 0.0, 0.0]); }
                if self.class == Class::Heal || shot { self.say(event::BOLT, [here[0], here[1] + 1.6, here[2], to[0], to[1] + 1.0, to[2]]); }
                if (self.class, n) == (Class::Dps, 3) { let a = self.attack(); self.mobs[i].bleed = (6.0, a * power / 6.0); let (h, c) = self.power(0.6); self.strike(i, h, 0, c, t); }
                else { let (h, c) = self.power(power); if (self.class, n) == (Class::Tank, 0) && self.mobs[i].rank < 2 { self.mobs[i].stun = 2.0; } self.strike(i, h, 0, c, t * if self.class == Class::Tank { 2.0 } else { 1.0 }); }
            },
        }
        true
    }
    /// Úskok: chvíle, kdy hrdinu nic nezasáhne.
    pub fn roll_away(&mut self) -> bool { if self.dodge < 1.0 || self.down > 0.0 { return false; } self.dodge -= 1.0; self.immune = 0.6; true }
    fn part(&self, who: usize) -> f64 { if who == 0 { self.hp / self.most() } else { self.allies[who - 1].hp / self.allies[who - 1].max } }

    // ---------- Čas ----------
    /// @param land výška země, nebo None, kde se nedá stát
    pub fn step(&mut self, dt: f64, land: &dyn Fn(f64, f64) -> Option<f64>) {
        self.clock += dt; self.time += dt; self.attack_wait -= dt; self.guard -= dt; self.immune -= dt; self.fight -= dt;
        for id in std::mem::take(&mut self.doomed) { if let Some(i) = self.find(id) { let hp = self.mobs[i].hp; self.strike(i, hp + 1.0, 0, false, 1.0); } }
        for w in &mut self.waits { *w = (*w - dt).max(0.0); } for b in &mut self.boosts { b.0 = (b.0 - dt).max(0.0); }
        self.dodge = (self.dodge + dt / 9.0).min(2.0); self.energy = (self.energy + dt * 7.0).min(100.0);
        if self.cheat & 4 != 0 { self.energy = 100.0; self.dodge = 2.0; self.waits = [0.0; 5]; }
        if self.place == Place::Peace { self.hp = self.most(); self.down = 0.0; return; }
        if self.down > 0.0 { self.down += dt; } else {
            if self.fight <= 0.0 { self.hp = (self.hp + self.most() * 0.06 * dt).min(self.most()); self.shield = 0.0; }
            if self.regen.0 > 0.0 { let was = self.regen.0; self.regen.0 -= dt; if was.ceil() != self.regen.0.ceil() { let h = self.regen.1; for w in 0..=self.allies.len() { self.mend(w, h); } } }
        }
        if self.act as u32 >= Move::Slash as u32 && self.act != Move::Die && self.time > 0.75 { self.act = Move::Idle; }
        if self.place == Place::Wild { self.camps(land); } else { self.mobs.retain(|m| m.dead < 6.0); }
        for i in 0..self.mobs.len() { if self.cheat & 8 != 0 && self.mobs[i].dead == 0.0 { self.mobs[i].act = Move::Idle; continue; } self.think(i, dt, land); }
        for i in 0..self.allies.len() { self.help(i, dt, land); }
    }
    /// Hrdina znovu ožije.
    pub fn rise(&mut self) { self.down = 0.0; self.hp = self.most(); self.energy = 100.0; self.immune = 3.0; self.act = Move::Idle; for m in &mut self.mobs { if m.dead == 0.0 { m.threat = [0.0; 3]; m.is_awake = false; m.hp = m.max; m.strike = None; m.slam_at = None; } } for a in &mut self.allies { a.hp = a.max; a.down = 0.0; } }

    fn think(&mut self, i: usize, dt: f64, land: &dyn Fn(f64, f64) -> Option<f64>) {
        let mut m = self.mobs[i].clone();
        m.time += dt;
        if m.dead > 0.0 { self.mobs[i].dead += dt; self.mobs[i].time = m.time; return; }
        if m.bleed.0 > 0.0 { let was = m.bleed.0; m.bleed.0 -= dt; if was.ceil() != m.bleed.0.ceil() { self.mobs[i].bleed = m.bleed; let h = m.bleed.1; self.strike(i, h, 0, false, 1.0); if self.mobs[i].dead > 0.0 { return; } m = self.mobs[i].clone(); } }
        m.stun -= dt; m.wait -= dt;
        let size = if m.rank == 2 { 2.4 } else { 0.9 };
        let spot = |s: &Self, who: usize| if who == 0 { s.at } else { s.allies[who - 1].at };
        let is_up = |s: &Self, who: usize| if who == 0 { s.down <= 0.0 } else { s.allies.get(who - 1).is_some_and(|a| a.down <= 0.0) };
        if !m.is_awake { let see = if m.rank == 2 { 15.0 } else { 9.5 }; if is_up(self, 0) && flat(m.at, self.at) < see && self.level < m.level + 15 { m.is_awake = true; m.threat[0] += 1.0; } }
        let enemy = m.is_awake.then(|| (0..=self.allies.len()).filter(|&w| is_up(self, w)).max_by(|&a, &b| (m.threat[a] - flat(m.at, spot(self, a)) * 0.01).total_cmp(&(m.threat[b] - flat(m.at, spot(self, b)) * 0.01)))).flatten();
        let strong = (4.0 + 3.4 * f64::from(m.level)) * [1.0, 1.9, 3.2][m.rank as usize];
        // velká rána bosse: kruh na zemi dá čas uhnout
        if let Some((at, left)) = m.slam_at { let left = left - dt; if left <= 0.0 { m.slam_at = None; for w in 0..=self.allies.len() { if flat(at, spot(self, w)) < 6.5 { self.wound(w, strong * 2.6, m.level); } } } else { m.slam_at = Some((at, left)); } }
        if let Some((left, who)) = m.strike { let left = left - dt; if left <= 0.0 { m.strike = None; if is_up(self, who) && flat(m.at, spot(self, who)) < size + 3.0 { let k = 0.85 + self.roll() * 0.3; self.wound(who, strong * k, m.level); } } else { m.strike = Some((left, who)); } }
        let busy = m.strike.is_some() || m.slam_at.is_some() || m.stun > 0.0;
        let mut go: Option<([f64; 2], f64)> = None;
        match enemy {
            Some(who) => {
                let to = spot(self, who); let d = flat(m.at, to);
                if flat(m.at, [m.home[0], 0.0, m.home[1]]) > 55.0 && self.place == Place::Wild { m.is_awake = false; m.threat = [0.0; 3]; m.hp = m.max; }
                else if !busy {
                    m.yaw = face(m.at, to); m.slam -= dt;
                    if m.rank == 2 && m.slam <= 0.0 && d < 14.0 { m.slam = 9.0; m.slam_at = Some((to, 1.7)); m.act = Move::Chop; m.time = 0.0; self.say(event::WARN, [to[0], to[1], to[2], 6.5, 1.7, 0.0]); }
                    else if d > size + 1.5 { go = Some(([to[0], to[2]], if m.rank == 2 { 4.4 } else { 5.3 })); }
                    else if m.wait <= 0.0 { m.wait = if m.rank == 2 { 1.9 } else { 2.0 }; m.strike = Some((0.42, who)); m.act = Move::Slash; m.time = 0.0; }
                    else if m.time > 0.7 { m.act = Move::Ready; }
                }
            }
            None => {
                m.wander.0 -= dt; let away = flat(m.at, [m.home[0], 0.0, m.home[1]]);
                if away > 9.0 { go = Some((m.home, if away > 20.0 { 7.0 } else { 1.5 })); } else if m.wander.0 < 0.0 { m.wander = (3.0 + self.random.next() * 7.0, self.random.next() * TAU); } else if m.wander.0 < 2.2 && self.place == Place::Wild { go = Some(([m.at[0] - m.wander.1.sin() * 4.0, m.at[2] - m.wander.1.cos() * 4.0], 1.3)); } else if m.time > 0.7 { m.act = Move::Idle; }
                if !m.is_awake && m.hp < m.max { m.hp = (m.hp + m.max * 0.1 * dt).min(m.max); }
            }
        }
        if let Some((to, speed)) = go {
            let (x, z) = (to[0] - m.at[0], to[1] - m.at[2]); let d = x.hypot(z).max(0.01);
            let (mut nx, mut nz) = (m.at[0] + x / d * speed * dt, m.at[2] + z / d * speed * dt);
            for (k, q) in self.mobs.iter().enumerate() { if k != i && q.dead == 0.0 { let (a, b) = (nx - q.at[0], nz - q.at[2]); let g = a.hypot(b); if g < 1.3 && g > 0.01 { nx += a / g * (1.3 - g) * 0.3; nz += b / g * (1.3 - g) * 0.3; } } }
            if let Some(y) = land(nx, nz) { if y - m.at[1] < 1.2 { m.at = [nx, y, nz]; } else { m.wander.1 += 1.0; } } else { m.wander.1 += 1.0; }
            m.yaw = x.atan2(z) + std::f64::consts::PI; let want = if speed > 3.0 { Move::Run } else { Move::Walk }; if m.act != want { m.act = want; m.time = 0.0; }
        }
        let threat = self.mobs[i].threat; for w in 0..3 { m.threat[w] = m.threat[w].max(if m.is_awake { threat[w] } else { 0.0 }); }
        self.mobs[i] = m;
    }
    /// Spolubojovník: drží se hrdiny, plní svou úlohu a uhýbá z kruhů.
    fn help(&mut self, i: usize, dt: f64, land: &dyn Fn(f64, f64) -> Option<f64>) {
        let mut a = self.allies[i].clone();
        a.time += dt; a.wait -= dt; a.big -= dt; a.guard -= dt;
        if a.down > 0.0 { let is_calm = self.fight <= 0.0; a.down -= if is_calm { dt * 3.0 } else { dt * 0.35 }; if a.down <= 0.0 { a.down = 0.0; a.hp = a.max * 0.5; a.act = Move::Idle; } self.allies[i] = a; return; }
        if self.fight <= 0.0 { a.hp = (a.hp + a.max * 0.07 * dt).min(a.max); }
        let level = f64::from(self.range.0); let power = (9.0 + 4.6 * level) * match a.class { Class::Tank => 0.6, Class::Dps => 1.15, Class::Heal => 0.75 };
        let foe = self.find(self.target).filter(|&q| self.mobs[q].is_awake).or_else(|| (0..self.mobs.len()).filter(|&q| self.mobs[q].dead == 0.0 && self.mobs[q].is_awake && flat(self.mobs[q].at, a.at) < 30.0).min_by(|&x, &y| flat(self.mobs[x].at, a.at).total_cmp(&flat(self.mobs[y].at, a.at))));
        let side = if i == 0 { -2.2 } else { 2.2 };
        let (s, c) = self.yaw.sin_cos();
        let mut goal = [self.at[0] + c * side + s * 2.6, self.at[2] - s * side + c * 2.6]; let mut near = 1.2;
        if let Some(q) = foe { let m = &self.mobs[q]; goal = [m.at[0], m.at[2]]; near = if a.class == Class::Heal { 11.0 } else if m.rank == 2 { 3.2 } else { 1.9 }; }
        for m in &self.mobs { if let Some((at, _)) = m.slam_at { if flat(at, a.at) < 7.0 && a.class != Class::Tank { let (x, z) = (a.at[0] - at[0], a.at[2] - at[2]); let d = x.hypot(z).max(0.1); goal = [at[0] + x / d * 9.0, at[2] + z / d * 9.0]; near = 0.3; } } }
        let (x, z) = (goal[0] - a.at[0], goal[1] - a.at[2]); let d = x.hypot(z);
        if d > near { let v = if d > 6.0 { 7.5 } else { 5.0 }; let (nx, nz) = (a.at[0] + x / d * v * dt, a.at[2] + z / d * v * dt); if let Some(y) = land(nx, nz) { a.at = [nx, y, nz]; } a.yaw = x.atan2(z) + std::f64::consts::PI; if a.act != Move::Run && a.time > 0.3 { a.act = Move::Run; a.time = 0.0; } }
        else if let Some(q) = foe {
            a.yaw = face(a.at, self.mobs[q].at);
            if a.wait <= 0.0 {
                a.wait = 1.1; a.time = 0.0; a.act = if a.class == Class::Heal { Move::Cast } else { Move::Slash }; self.fight = 2.0_f64.max(self.fight);
                let (to, from) = (self.mobs[q].at, a.at);
                if a.class == Class::Tank && a.big <= 0.0 { a.big = 8.0; a.guard = 4.0; a.act = Move::Block; for m in &mut self.mobs { if m.dead == 0.0 && flat(m.at, a.at) < 12.0 { m.threat[i + 1] = m.threat.iter().fold(0.0, |x: f64, y| x.max(*y)) * 1.2 + 40.0; } } }
                self.allies[i] = a.clone();
                if a.class == Class::Heal {
                    let low = (0..=self.allies.len()).filter(|&w| if w == 0 { self.down <= 0.0 } else { self.allies[w - 1].down <= 0.0 }).min_by(|&x, &y| self.part(x).total_cmp(&self.part(y))).unwrap_or(0);
                    if self.part(low) < 0.82 { self.mend(low, power * 2.8); a.hp = self.allies[i].hp; self.allies[i] = a; return; }
                    self.say(event::BOLT, [from[0], from[1] + 1.6, from[2], to[0], to[1] + 1.0, to[2]]);
                }
                let hit = power * (0.9 + self.random.next() * 0.2); self.strike(q, hit, i + 1, false, if a.class == Class::Tank { 5.0 } else { 0.8 });
                return;
            }
        } else if a.time > 0.8 { a.act = Move::Idle; }
        self.allies[i] = a;
    }

    // ---------- Výbava ----------
    pub fn wear(&mut self, n: usize) -> bool { if n >= self.bag.len() || u32::from(self.bag[n].level) > self.level + 1 { return false; } let item = self.bag.remove(n); let s = item.slot as usize % SLOTS; if let Some(old) = self.worn[s].replace(item) { self.bag.push(old); } self.hp = self.hp.min(self.most()); true }
    pub fn strip(&mut self, s: usize) -> bool { if s >= SLOTS || self.bag.len() >= self.room { return false; } match self.worn[s].take() { Some(i) => { self.bag.push(i); true } None => false } }
    /// Kovář: +1 až +9. @returns 1 povedlo se, 0 nepovedlo, −1 nejde
    pub fn forge(&mut self, s: usize) -> i32 { let Some(plus) = self.worn.get(s).copied().flatten().map(|i| i.plus) else { return -1 }; if plus >= 9 { return -1; } let ok = self.roll() < 1.0 - f64::from(plus) * 0.085; if let Some(i) = self.worn[s].as_mut() { if ok { i.plus += 1; } } i32::from(ok) }

    // ---------- Uložení ----------
    pub fn save(&self) -> Vec<f64> {
        let mut v = vec![2.0, f64::from(self.class as u32), f64::from(self.level), self.xp];
        let put = |v: &mut Vec<f64>, i: &Item| v.extend([f64::from(i.slot), f64::from(i.rarity), f64::from(i.plus), f64::from(i.level), f64::from(i.seed), f64::from(i.source)]);
        for w in &self.worn { match w { Some(i) => put(&mut v, i), None => v.extend([-1.0, 0.0, 0.0, 0.0, 0.0, 0.0]) } }
        for i in &self.bag { put(&mut v, i); }
        v
    }
    pub fn load(v: &[f64], seed: u32) -> Option<Self> {
        // verze 1 měla osm míst, verze 2 jich má dvanáct
        let slots = match v.first() { Some(&1.0) => 8, Some(&2.0) => SLOTS, _ => return None };
        if v.len() < 4 + slots * 6 || !v.iter().all(|n| n.is_finite()) { return None; }
        let mut g = Rpg::new(Class::from(v[1] as u32), seed);
        g.level = (v[2] as u32).clamp(1, TOP_LEVEL); g.xp = v[3].max(0.0);
        let item = |q: &[f64]| (q[0] >= 0.0).then(|| Item { slot: q[0] as u8 % SLOTS as u8, rarity: (q[1] as u8).min(5), plus: (q[2] as u8).min(9), level: (q[3] as u16).clamp(1, 120), seed: q[4] as u16, source: q[5] as u16 });
        for (s, q) in v[4..4 + slots * 6].chunks(6).enumerate() { let i = item(q); if i.is_some() || slots == SLOTS || !ARMOR_SLOTS.contains(&s) { g.worn[s] = i; } }
        g.bag = v[4 + slots * 6..].chunks_exact(6).filter_map(item).take(BAG_TOP).collect();
        g.hp = g.most();
        Some(g)
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    fn geared(class: Class, level: u32) -> Rpg { let mut g = Rpg::new(class, 5); g.level = level; for s in 0..SLOTS { g.worn[s] = Some(Item { slot: s as u8, rarity: 1, plus: 0, level: level as u16, seed: 2, source: 0 }); } g.hp = g.most(); g }
    /// Jednoduchý hráč: jde k nepříteli, mlátí, používá dovednosti a uhýbá z kruhů.
    fn play(g: &mut Rpg, seconds: f64) -> u32 {
        let (mut deaths, mut circle) = (0, None::<([f64; 3], f64)>);
        for _ in 0..(seconds * 30.0) as u32 {
            g.events.clear(); g.step(1.0 / 30.0, &|_, _| Some(8.0));
            for e in &g.events { if e[0] == event::WARN { circle = Some(([e[1], e[2], e[3]], e[5])); } }
            if let Some((at, left)) = circle { circle = (left > 0.0).then_some((at, left - 1.0 / 30.0)); }
            if g.down > 0.0 { deaths += 1; g.rise(); g.at = [0.0, 8.0, 0.0]; continue; }
            let Some(i) = (0..g.mobs.len()).filter(|&i| g.mobs[i].dead == 0.0).min_by(|&a, &b| flat(g.mobs[a].at, g.at).total_cmp(&flat(g.mobs[b].at, g.at))) else { if g.is_done { return deaths; } g.at[0] += 0.2; continue };
            let (to, size) = (g.mobs[i].at, if g.mobs[i].rank == 2 { 3.4 } else { 2.2 }); let d = flat(to, g.at); g.yaw = face(g.at, to); g.target = g.mobs[i].id;
            let near = if g.class == Class::Heal { 15.0 } else { size };
            let flee = circle.filter(|c| flat(c.0, g.at) < 7.2);
            let (x, z) = if let Some((at, _)) = flee { let (x, z) = (g.at[0] - at[0] + 0.1, g.at[2] - at[2]); let q = x.hypot(z).max(0.1); (x / q, z / q) } else if d > near { ((to[0] - g.at[0]) / d, (to[2] - g.at[2]) / d) } else { (0.0, 0.0) };
            g.at[0] += x * 6.0 / 30.0; g.at[2] += z * 6.0 / 30.0;
            if d < 27.0 { for n in [4, 0, 2, 3, 1] { if n == 4 && g.hp > g.most() * 0.4 && g.class != Class::Dps { continue; } if g.class == Class::Heal && n == 1 && g.part(0).min(g.allies.iter().map(|a| a.hp / a.max).fold(1.0, f64::min)) > 0.75 { continue; } g.cast(n); } g.swing(); }
        }
        deaths
    }
    #[test]
    fn bags_and_test_mode() {
        let mut g = geared(Class::Dps, 20); let item = Item { slot: 3, level: 5, ..Item::default() };
        while g.gain(item) {} assert_eq!(g.bag.len(), BAG); g.room = 75; while g.gain(item) {} assert_eq!(g.bag.len(), 75);
        let q = Rpg::load(&g.save(), 1).unwrap(); assert_eq!(q.bag.len(), 75, "větší batoh se načte celý");
        assert!(!g.call(0, 5, 0, [0.0; 3]), "v bezpečí se nepřátelé nevolají");
        g.enter(Place::Dungeon, (17, 20), 1, 4, 3); let n = g.mobs.len(); assert!(g.call(2, 20, 2, [2.0, 8.0, 0.0])); assert_eq!(g.mobs.len(), n + 1);
        g.cheat = 1; let hp = g.hp; g.wound(0, 1e6, 20); g.bruise(0.9); assert_eq!(g.hp, hp); g.cheat = 2; g.strike(n, 1.0, 0, false, 1.0); assert!(g.mobs[n].dead > 0.0); assert_eq!(g.cleared, 0, "přivolaný nepřítel neposouvá dungeon"); assert!(!g.is_done);
        g.cheat = 0; g.wound(0, 1e6, 20); assert!(g.down > 0.0); g.set_level(500); assert_eq!(g.level, TOP_LEVEL);
    }
    #[test]
    fn potions_and_database_items() {
        let mut g = geared(Class::Dps, 20); let (a, h) = (g.attack(), g.cut(100.0, 20)); g.drink(0, 0.24, 180.0); g.drink(1, 0.12, 180.0); g.drink(2, 0.18, 180.0);
        assert!((g.attack() / a - 1.24).abs() < 1e-9); assert!((g.gear().haste - 0.12).abs() < 0.2); assert!((g.cut(100.0, 20) / h - 0.82).abs() < 1e-9);
        for _ in 0..1900 { g.step(0.1, &|_, _| Some(8.0)); } assert!((g.attack() - a).abs() < 1e-9, "lektvar vyprchá");
        g.energy = 10.0; g.drink(3, 50.0, 0.0); assert!((g.energy - 60.0).abs() < 1e-9); g.drink(9, 1.0, 1.0); g.drink(0, f64::NAN, 1.0); assert!(g.attack().is_finite());
        let world = Item { slot: 3, rarity: 2, level: 30, ..Item::default() }; assert_eq!(world.stats(), Item { source: 5000, ..world }.stats(), "databáze není z dungeonu"); assert!(Item { source: 3, ..world }.stats().armor > world.stats().armor);
    }
    #[test]
    fn every_class_clears_dungeons() {
        for class in [Class::Tank, Class::Dps, Class::Heal] { for level in [6, 30, 60, 99] {
            let mut g = geared(class, level); g.enter(Place::Dungeon, (level.saturating_sub(3).max(1), level), 2, 6, 9);
            let deaths = play(&mut g, 600.0);
            println!("{class:?} {level}: {:.0} s, smrti {deaths}, kořist {}", g.clock, g.bag.len());
            assert!(g.is_done, "{class:?} {level} nedošel"); assert!(deaths <= 3, "{class:?} {level} umřel {deaths}x"); assert!(g.clock > 40.0, "{class:?} {level} moc snadné"); assert!(g.bag.iter().any(|i| i.source == 2 && i.rarity >= 2));
        } }
    }
    #[test]
    fn wild_levels_up() {
        for class in [Class::Tank, Class::Dps, Class::Heal] { let mut g = Rpg::new(class, 3); g.at = [200.0, 8.0, 0.0]; g.enter(Place::Wild, (1, 3), 0, 0, 4); let deaths = play(&mut g, 600.0); println!("{class:?}: úroveň {} za 10 minut, smrti {deaths}", g.level); assert!(g.level >= 4 && g.level < 20); }
    }
    #[test]
    fn whole_road_is_finite() { let total: f64 = (1..TOP_LEVEL).map(|l| need(l) / ((9.0 + 5.2 * f64::from(l)) * 1.3) * 9.0).sum::<f64>() / 3600.0; println!("cesta na 99 zhruba {total:.0} hodin"); assert!((15.0..120.0).contains(&total)); }
    #[test]
    fn saves_and_loads() { let mut g = geared(Class::Heal, 42); g.gain(Item { slot: 6, rarity: 4, plus: 3, level: 40, seed: 9, source: 7 }); let q = Rpg::load(&g.save(), 1).unwrap(); assert_eq!((q.class, q.level, &q.worn, &q.bag), (g.class, g.level, &g.worn, &g.bag)); assert!(Rpg::load(&[1.0, 2.0], 1).is_none());
        let mut old = vec![1.0, 1.0, 9.0, 0.0]; for s in 0..8 { old.extend(if s == 3 { [3.0, 2.0, 0.0, 9.0, 5.0, 0.0] } else { [-1.0, 0.0, 0.0, 0.0, 0.0, 0.0] }); } let q = Rpg::load(&old, 1).unwrap(); assert_eq!((q.level, q.worn[3].unwrap().level), (9, 9)); assert!(ARMOR_SLOTS.iter().all(|&s| q.worn[s].is_some())); }
    #[test]
    fn better_gear_is_better() { let a = Item { slot: 0, rarity: 1, level: 10, ..Item::default() }; for b in [Item { rarity: 2, ..a }, Item { plus: 1, ..a }, Item { level: 11, ..a }, Item { source: 1, ..a }] { assert!(b.score() > a.score() && b.price() >= a.price()); } let mut g = geared(Class::Dps, 20); for _ in 0..200 { g.forge(0); } assert_eq!(g.worn[0].unwrap().plus, 9); assert_eq!(g.forge(0), -1); }
}