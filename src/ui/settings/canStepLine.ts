import type { Cat } from '@/domain/cat/cat';

export const isCanStepLineShown = ({ pellets, wetFoods }: Cat): boolean => pellets.length > 0 && wetFoods.length > 0;
