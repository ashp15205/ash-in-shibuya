const ratios = [4.056, 2.301, 1.595, 1.248, 1.001, 0.796];
const limits = [62, 110, 158, 202, 252, 317].map(kmh => kmh / 3.6);
const reverseRatio = 3.383;
export const reverseSpeed = 75 / 3.6;
export const topSpeed = limits[5];
const pull = [10.8, 8.6, 7.2, 6.1, 5.2, 4.35];
// Derive engine speed from wheel speed and gearing. Use the specified
// road speeds for shifting so rounded ratios cannot move the shift points.
const finalDrive = 7100 / (topSpeed * ratios[5]);
export function drivetrain() {
    let gear = 0, shift = 0, rpm = 850;
    function step(speed, dt, power) {
        if (speed < 1) {
            gear = shift = 0;
            if (Math.abs(speed) < 0.01)
                rpm = 850;
        }
        else if (shift <= 0) {
            if (gear < 5 && speed >= limits[gear]) {
                gear++;
                shift = 0.12;
            }
            else if (gear && speed < limits[gear - 1] * 0.86) {
                gear--;
                shift = 0.12;
            }
        }
        const ratio = speed < 0 ? reverseRatio : ratios[gear];
        const target = Math.max(power ? 2900 : 850, Math.abs(speed) * finalDrive * ratio);
        rpm += (target - rpm) * (1 - Math.exp(-dt * 22));
        const clutch = 1 - 0.58 * Math.sin(Math.PI * shift / 0.12);
        shift = Math.max(0, shift - dt);
        const torque = 1 - 0.1 * ((target - 4900) / 2600) ** 2;
        return (speed < 0 ? 5 : pull[gear]) * torque * clutch;
    }
    return {
        step,
        get limit() { return limits[gear]; },
        get gear() { return gear + 1; },
        get rpm() { return rpm; },
    };
}
