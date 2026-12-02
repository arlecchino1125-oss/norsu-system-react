import { describe, expect, it } from 'vitest';
import {
    PH_REGIONS,
    buildStreetBarangayOptions,
    getImmediateBarangaysForCity,
    getImmediateCitiesForProvince,
    getProvinceOptionsForRegion,
    inferProvinceAndRegionFromCity,
    inferRegionFromProvince,
} from './phLocationService';

describe('phLocationService', () => {
    it('includes Region XVIII (NIR), Region VII, Region VI, and all Philippine regions', () => {
        const values = PH_REGIONS.map((r) => r.value);
        expect(values).toContain('Region XVIII (NIR)');
        expect(values).toContain('Region VII (Central Visayas)');
        expect(values).toContain('Region VI (Western Visayas)');
        expect(values).toContain('National Capital Region (NCR)');
        expect(values).toContain('Other');
    });

    it('prioritizes Negros Oriental, Negros Occidental, and Siquijor for Region XVIII (NIR)', () => {
        const provinces = getProvinceOptionsForRegion('Region XVIII (NIR)');
        expect(provinces.slice(0, 3)).toEqual(['Negros Oriental', 'Negros Occidental', 'Siquijor']);
        expect(provinces).toContain('Cebu');
    });

    it('returns cities/municipalities for Negros Oriental and infers province/region/zipCode from city', () => {
        const cities = getImmediateCitiesForProvince('Negros Oriental');
        expect(cities).toContain('Guihulngan City');
        expect(cities).toContain('Dumaguete City');
        expect(cities).toContain('La Libertad');

        const inferred = inferProvinceAndRegionFromCity('Guihulngan City');
        expect(inferred).toEqual({
            province: 'Negros Oriental',
            region: 'Region XVIII (NIR)',
            zipCode: '6214',
        });
        expect(inferRegionFromProvince('Cebu')).toBe('Region VII (Central Visayas)');
    });

    it('builds barangay and street/sitio choices for a city and supports dynamic search prefixes', () => {
        const barangays = getImmediateBarangaysForCity('Guihulngan City');
        expect(barangays).toContain('Poblacion');
        expect(barangays).toContain('Hibaiyo');

        const options = buildStreetBarangayOptions(barangays, 'Sitio Maligaya');
        expect(options[0]).toBe('Sitio Maligaya, Brgy. Poblacion');
        expect(options).toContain('Brgy. Poblacion');
        expect(options).toContain('Purok 1, Brgy. Poblacion');
    });
});

