import { parseFoodCatalog, type FoodCatalog } from '../foodCatalog';
import shippedCatalog from '../foodCatalogFile.json';
import { theValueOf } from './theValueOf';

export const theShippedCatalog = (): FoodCatalog => theValueOf(parseFoodCatalog(shippedCatalog));
