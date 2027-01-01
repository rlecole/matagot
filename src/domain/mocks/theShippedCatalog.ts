import { parseFoodCatalog, type FoodCatalog } from '@/domain/food/foodCatalog';
import shippedCatalog from '@/domain/food/foodCatalogFile.json';
import { theValueOf } from './theValueOf';

export const theShippedCatalog = (): FoodCatalog => theValueOf(parseFoodCatalog(shippedCatalog));
