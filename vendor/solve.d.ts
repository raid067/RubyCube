declare const Cube: {
  initSolver(): void;
  scramble(): string;
  fromString(state: string): { solve(): string };
};
export default Cube;
