import {
  detectWindowChrome,
  needsX11ForAppResize,
  usesAppDrawnResize,
} from '@/shared/windowChrome';

describe('detectWindowChrome', () => {
  it('lets Hyprland own the window edge and shadow', () => {
    expect(detectWindowChrome('linux', { HYPRLAND_INSTANCE_SIGNATURE: 'abc_1_2' })).toBe(
      'compositor'
    );
    expect(detectWindowChrome('linux', { XDG_CURRENT_DESKTOP: 'Hyprland' })).toBe('compositor');
  });

  it('keeps the app-drawn shadow on desktops that do not shadow frameless windows', () => {
    expect(detectWindowChrome('linux', { XDG_CURRENT_DESKTOP: 'ubuntu:GNOME' })).toBe('app');
    expect(detectWindowChrome('linux', { XDG_CURRENT_DESKTOP: 'KDE' })).toBe('app');
    expect(detectWindowChrome('linux', {})).toBe('app');
  });

  it('never uses compositor chrome off Linux', () => {
    expect(detectWindowChrome('darwin', { HYPRLAND_INSTANCE_SIGNATURE: 'x' })).toBe('app');
    expect(detectWindowChrome('win32', {})).toBe('app');
  });
});

describe('usesAppDrawnResize', () => {
  it('is on for app chrome on Linux and Windows, off on macOS and compositor chrome', () => {
    expect(usesAppDrawnResize('linux', 'app')).toBe(true);
    expect(usesAppDrawnResize('win32', 'app')).toBe(true);
    expect(usesAppDrawnResize('linux', 'compositor')).toBe(false);
    expect(usesAppDrawnResize('darwin', 'app')).toBe(false);
  });
});

describe('needsX11ForAppResize', () => {
  it('needs XWayland only on Linux desktops without compositor chrome', () => {
    expect(needsX11ForAppResize('linux', { HYPRLAND_INSTANCE_SIGNATURE: 'x' })).toBe(false);
    expect(needsX11ForAppResize('linux', { XDG_CURRENT_DESKTOP: 'ubuntu:GNOME' })).toBe(true);
    expect(needsX11ForAppResize('win32', {})).toBe(false);
  });
});
