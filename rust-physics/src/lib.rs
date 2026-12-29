#![no_std]

#[cfg(target_arch = "wasm32")]
use core::arch::wasm32::{f64x2, f64x2_add, f64x2_mul, f64x2_splat, f64x2_sub};

const AIR_DENSITY_KG_M3: f64 = 1.225;
const GRAVITY_MS2: f64 = 9.80665;
const ROLLING_COEFF: f64 = 0.011;

#[repr(C)]
pub struct AeroForcePair {
    pub drag_force_n: f64,
    pub downforce_n: f64,
}

#[no_mangle]
pub extern "C" fn compute_aero_drag_scalar(
    speed_ms: f64,
    drag_coeff: f64,
    frontal_area_m2: f64,
) -> f64 {
    0.5 * AIR_DENSITY_KG_M3 * drag_coeff * frontal_area_m2 * speed_ms * speed_ms
}

#[no_mangle]
pub extern "C" fn compute_downforce_scalar(
    speed_ms: f64,
    downforce_coeff: f64,
    frontal_area_m2: f64,
) -> f64 {
    0.5 * AIR_DENSITY_KG_M3 * downforce_coeff * frontal_area_m2 * speed_ms * speed_ms
}

#[no_mangle]
pub extern "C" fn compute_limiter_bleed_n(
    mass_kg: f64,
    speed_ms: f64,
    top_speed_ms: f64,
    nitro_active: i32,
) -> f64 {
    if nitro_active != 0 || speed_ms <= top_speed_ms + 0.05 {
        return 0.0;
    }
    let excess = speed_ms - top_speed_ms;
    let decel = 3.2 + excess * 0.55;
    let clamped = if decel > 20.0 { 20.0 } else { decel };
    -mass_kg * clamped
}

#[cfg(target_arch = "wasm32")]
#[no_mangle]
pub unsafe extern "C" fn step_aero_f64x2_simd(
    speeds_ptr: *const f64,
    drag_area_ptr: *const f64,
    downforce_area_ptr: *const f64,
    out_drag_ptr: *mut f64,
    out_downforce_ptr: *mut f64,
    count: usize,
) {
    let half_rho = f64x2_splat(0.5 * AIR_DENSITY_KG_M3);
    let mut i = 0;
    while i + 2 <= count {
        let v = *(speeds_ptr.add(i) as *const v128);
        let v2 = f64x2_mul(v, v);
        let q = f64x2_mul(half_rho, v2);
        let cda = *(drag_area_ptr.add(i) as *const v128);
        let cla = *(downforce_area_ptr.add(i) as *const v128);
        *(out_drag_ptr.add(i) as *mut v128) = f64x2_mul(q, cda);
        *(out_downforce_ptr.add(i) as *mut v128) = f64x2_mul(q, cla);
        i += 2;
    }
    while i < count {
        let v = *speeds_ptr.add(i);
        let q = 0.5 * AIR_DENSITY_KG_M3 * v * v;
        *out_drag_ptr.add(i) = q * *drag_area_ptr.add(i);
        *out_downforce_ptr.add(i) = q * *downforce_area_ptr.add(i);
        i += 1;
    }
}

#[no_mangle]
pub unsafe extern "C" fn step_soa_batch_c_style(
    pos_x_ptr: *mut f64,
    pos_z_ptr: *mut f64,
    vel_x_ptr: *mut f64,
    vel_z_ptr: *mut f64,
    mass_ptr: *const f64,
    cda_ptr: *const f64,
    top_speed_ptr: *const f64,
    drive_force_ptr: *const f64,
    heading_ptr: *const f64,
    nitro_flags_ptr: *const u8,
    count: usize,
    dt: f64,
) {
    let mut i = 0;
    while i < count {
        let vx = *vel_x_ptr.add(i);
        let vz = *vel_z_ptr.add(i);
        let speed = libm::hypot(vx, vz);
        let m = *mass_ptr.add(i);
        let cda = *cda_ptr.add(i);
        let drag = 0.5 * AIR_DENSITY_KG_M3 * cda * speed * speed;
        let rr = m * GRAVITY_MS2 * ROLLING_COEFF;
        let limiter = compute_limiter_bleed_n(
            m,
            speed,
            *top_speed_ptr.add(i),
            *nitro_flags_ptr.add(i) as i32,
        );
        let net_long = *drive_force_ptr.add(i) - drag - rr + limiter;
        let accel = net_long / m;
        let h = *heading_ptr.add(i);
        let fx = -libm::sin(h);
        let fz = -libm::cos(h);
        let nvx = vx + fx * accel * dt;
        let nvz = vz + fz * accel * dt;
        *vel_x_ptr.add(i) = nvx;
        *vel_z_ptr.add(i) = nvz;
        *pos_x_ptr.add(i) += nvx * dt;
        *pos_z_ptr.add(i) += nvz * dt;
        i += 1;
    }
}
