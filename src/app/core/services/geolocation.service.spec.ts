import { APPROXIMATE_ACCURACY_M, formatAccuracy, isApproximate } from './geolocation.service';

describe('location accuracy', () => {
  const at = (accuracy: number) => ({ lat: 7.47, lng: 80.62, accuracy });

  it('trusts GPS and Wi-Fi fixes', () => {
    expect(isApproximate(at(25))).toBe(false);
    expect(isApproximate(at(APPROXIMATE_ACCURACY_M))).toBe(false);
  });

  it('flags IP-based guesses as approximate', () => {
    expect(isApproximate(at(APPROXIMATE_ACCURACY_M + 1))).toBe(true);
    expect(isApproximate(at(40000))).toBe(true);
  });

  it('treats a missing position as not approximate', () => {
    expect(isApproximate(null)).toBe(false);
  });

  it('formats metres and kilometres', () => {
    expect(formatAccuracy(487.6)).toBe('±488 m');
    expect(formatAccuracy(12400)).toBe('±12 km');
  });
});
