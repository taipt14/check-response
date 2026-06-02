import { MappingRule } from './MappingRule';

export interface ApiMapping {
  description: string;
  mappings: MappingRule[];
}

export interface MappingConfig {
  [urlPattern: string]: ApiMapping;
}
