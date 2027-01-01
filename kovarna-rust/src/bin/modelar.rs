//! Vyrobí model ke schválení: `cargo run --release --bin modelar hrdina soubor.bin`
#[path = "../modely/mod.rs"]
mod modely;

fn main() {
    let a: Vec<String> = std::env::args().collect();
    let mut parts = match a.get(1).map(String::as_str) {
        Some("hrdina") => modely::hrdina::parts(),
        _ => { eprintln!("Použití: modelar <model> <soubor>. Modely: hrdina."); std::process::exit(1) }
    };
    // třetí číslo zhrubne síť, třeba 1.6 pro náhled v prohlížeči
    let coarse: f64 = a.get(3).and_then(|v| v.parse().ok()).unwrap_or(1.0);
    for p in &mut parts { p.cell *= coarse; }
    let t = std::time::Instant::now();
    let m = modely::build(&parts);
    modely::save(&m, a.get(2).map_or("model.bin", String::as_str)).expect("zápis modelu");
    println!("celkem {} vrcholů, {} trojúhelníků, {:.1} s", m.at.len(), m.index.len() / 3, t.elapsed().as_secs_f64());
}
