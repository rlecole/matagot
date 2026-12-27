// A step of 137° keeps neighbouring Cats far apart on the colour wheel, however many there are.
const HUE_STEP = 137;
const FIRST_HUE = 18;

export const circleColour = (position: number): string => `hsl(${(FIRST_HUE + position * HUE_STEP) % 360} 62% 52%)`;
