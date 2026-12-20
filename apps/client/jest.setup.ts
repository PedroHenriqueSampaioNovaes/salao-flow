import '@testing-library/jest-dom';

// O jsdom não implementa ResizeObserver, usado por componentes do Radix (ex.: Switch).
global.ResizeObserver ??= class {
  observe() {}
  unobserve() {}
  disconnect() {}
};
