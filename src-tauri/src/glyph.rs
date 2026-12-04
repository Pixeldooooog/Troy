//! Menu row icons drawn in code. Native menus show colour only through images,
//! and a row cannot carry both an image and a check mark, so each icon has two
//! slots: a gold check for the market shown in the menu bar, then a coloured
//! mark for today's direction. Drawn at 2× for an 18 pt menu row.
use troy_core::storage::UpDown;

pub const WIDTH: u32 = 56;
pub const HEIGHT: u32 = 36;

/// Direction of today's change, as shown by the menu mark and the title arrow.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Move {
    Up,
    Down,
    Flat,
    /// No price or no previous close to compare with.
    Unknown,
}

impl Move {
    /// Uses the same 0.005 % rounding as the printed change.
    pub fn of(pct: Option<f64>) -> Self {
        match pct {
            Some(p) if p >= 0.005 => Self::Up,
            Some(p) if p <= -0.005 => Self::Down,
            Some(_) => Self::Flat,
            None => Self::Unknown,
        }
    }
}

const GOLD: [u8; 3] = [0xc9, 0x9a, 0x3e];
const RED: [u8; 3] = [0xe0, 0x54, 0x4b];
const GREEN: [u8; 3] = [0x26, 0xa2, 0x69];
const GREY: [u8; 3] = [0x8e, 0x8e, 0x93];

type Shape = Box<dyn Fn(f32, f32) -> bool>;

/// RGBA pixels for one row icon.
pub fn rgba(pinned: bool, mv: Move, up_down: UpDown) -> Vec<u8> {
    let (rise, fall) = match up_down {
        UpDown::Red => (RED, GREEN),
        UpDown::Green => (GREEN, RED),
    };
    let mut layers: Vec<([u8; 3], Shape)> = vec![];
    if pinned {
        layers.push((
            GOLD,
            Box::new(|x, y| {
                near_segment(x, y, (6.0, 18.5), (10.5, 23.0), 1.4)
                    || near_segment(x, y, (10.5, 23.0), (18.5, 12.5), 1.4)
            }),
        ));
    }
    let mark: ([u8; 3], Shape) = match mv {
        Move::Up => (
            rise,
            Box::new(|x, y| in_triangle(x, y, (33.0, 23.5), (47.0, 23.5), (40.0, 12.0))),
        ),
        Move::Down => (
            fall,
            Box::new(|x, y| in_triangle(x, y, (33.0, 12.5), (47.0, 12.5), (40.0, 24.0))),
        ),
        Move::Flat => (
            GREY,
            Box::new(|x, y| (34.0..=46.0).contains(&x) && (16.6..=19.4).contains(&y)),
        ),
        Move::Unknown => (
            GREY,
            Box::new(|x, y| (x - 40.0).powi(2) + (y - 18.0).powi(2) <= 2.6f32.powi(2)),
        ),
    };
    layers.push(mark);

    // 4×4 supersampling for smooth edges.
    let mut out = vec![0u8; (WIDTH * HEIGHT * 4) as usize];
    for py in 0..HEIGHT {
        for px in 0..WIDTH {
            for (color, shape) in &layers {
                let mut hits = 0;
                for sy in 0..4 {
                    for sx in 0..4 {
                        let x = px as f32 + (sx as f32 + 0.5) / 4.0;
                        let y = py as f32 + (sy as f32 + 0.5) / 4.0;
                        hits += shape(x, y) as u32;
                    }
                }
                if hits > 0 {
                    let i = ((py * WIDTH + px) * 4) as usize;
                    out[i..i + 3].copy_from_slice(color);
                    out[i + 3] = (hits * 255 / 16) as u8;
                }
            }
        }
    }
    out
}

fn in_triangle(x: f32, y: f32, a: (f32, f32), b: (f32, f32), c: (f32, f32)) -> bool {
    let side = |p: (f32, f32), q: (f32, f32)| (q.0 - p.0) * (y - p.1) - (q.1 - p.1) * (x - p.0);
    let (d1, d2, d3) = (side(a, b), side(b, c), side(c, a));
    !((d1 < 0.0 || d2 < 0.0 || d3 < 0.0) && (d1 > 0.0 || d2 > 0.0 || d3 > 0.0))
}

fn near_segment(x: f32, y: f32, a: (f32, f32), b: (f32, f32), radius: f32) -> bool {
    let (dx, dy) = (b.0 - a.0, b.1 - a.1);
    let t = (((x - a.0) * dx + (y - a.1) * dy) / (dx * dx + dy * dy)).clamp(0.0, 1.0);
    let (cx, cy) = (a.0 + t * dx, a.1 + t * dy);
    (x - cx).powi(2) + (y - cy).powi(2) <= radius * radius
}

#[cfg(test)]
mod tests {
    use super::*;

    fn pixel(img: &[u8], x: u32, y: u32) -> [u8; 4] {
        let i = ((y * WIDTH + x) * 4) as usize;
        [img[i], img[i + 1], img[i + 2], img[i + 3]]
    }

    #[test]
    fn direction_follows_rounding() {
        assert_eq!(Move::of(Some(0.21)), Move::Up);
        assert_eq!(Move::of(Some(-0.004)), Move::Flat);
        assert_eq!(Move::of(Some(-0.06)), Move::Down);
        assert_eq!(Move::of(None), Move::Unknown);
    }

    #[test]
    fn marks_use_rise_and_fall_colours_and_the_check_only_when_pinned() {
        let up = rgba(false, Move::Up, UpDown::Red);
        assert_eq!(pixel(&up, 40, 20), [RED[0], RED[1], RED[2], 255]);
        assert_eq!(pixel(&up, 10, 22)[3], 0, "no check when not pinned");
        let down = rgba(true, Move::Down, UpDown::Red);
        assert_eq!(pixel(&down, 40, 16)[..3], GREEN);
        assert_eq!(pixel(&down, 10, 22)[..3], GOLD);
        let green_up = rgba(false, Move::Up, UpDown::Green);
        assert_eq!(pixel(&green_up, 40, 20)[..3], GREEN);
    }
}
