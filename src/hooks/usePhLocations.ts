import { useEffect, useMemo, useState } from 'react';
import type { SelectOption } from '../components/ui/SearchableSelect';
import {
    PH_REGIONS,
    buildStreetBarangayOptions,
    fetchBarangaysForCity,
    fetchCitiesForProvince,
    getImmediateBarangaysForCity,
    getImmediateCitiesForProvince,
    getProvinceOptionsForRegion,
    searchStreetsAndBarangaysOnline,
} from '../services/phLocationService';

interface UsePhLocationsParams {
    region?: string;
    province?: string;
    city?: string;
    street?: string;
}

export function usePhLocations({ region, province, city, street }: UsePhLocationsParams) {
    const [cities, setCities] = useState<string[]>(() => getImmediateCitiesForProvince(province, region));
    const [barangays, setBarangays] = useState<string[]>(() => getImmediateBarangaysForCity(city));
    const [onlineStreetSuggestions, setOnlineStreetSuggestions] = useState<string[]>([]);
    const [streetSearchTerm, setStreetSearchTerm] = useState('');
    const [isLoadingCities, setIsLoadingCities] = useState(false);
    const [isLoadingStreets, setIsLoadingStreets] = useState(false);

    // Sync & fetch cities when province or region changes
    useEffect(() => {
        let isCancelled = false;
        const immediate = getImmediateCitiesForProvince(province, region);
        setCities(immediate);

        if (!province) {
            setIsLoadingCities(false);
            return;
        }

        setIsLoadingCities(true);
        fetchCitiesForProvince(province)
            .then((fetched) => {
                if (!isCancelled && fetched.length > 0) {
                    setCities(fetched);
                }
            })
            .finally(() => {
                if (!isCancelled) {
                    setIsLoadingCities(false);
                }
            });

        return () => {
            isCancelled = true;
        };
    }, [province, region]);

    // Sync & fetch barangays when city or province changes
    useEffect(() => {
        let isCancelled = false;
        const immediate = getImmediateBarangaysForCity(city);
        setBarangays(immediate);

        if (!city) {
            return;
        }

        fetchBarangaysForCity(city, province).then((fetched) => {
            if (!isCancelled && fetched.length > 0) {
                setBarangays(fetched);
            }
        });

        return () => {
            isCancelled = true;
        };
    }, [city, province]);

    // Debounced online street/sitio/barangay lookup via OpenStreetMap Nominatim when typing in search bar
    useEffect(() => {
        const trimmed = streetSearchTerm.trim();
        if (trimmed.length < 3) {
            setOnlineStreetSuggestions([]);
            setIsLoadingStreets(false);
            return;
        }

        let isCancelled = false;
        setIsLoadingStreets(true);
        const timer = setTimeout(() => {
            searchStreetsAndBarangaysOnline(trimmed, city, province)
                .then((results) => {
                    if (!isCancelled) {
                        setOnlineStreetSuggestions(results);
                    }
                })
                .finally(() => {
                    if (!isCancelled) {
                        setIsLoadingStreets(false);
                    }
                });
        }, 280);

        return () => {
            isCancelled = true;
            clearTimeout(timer);
        };
    }, [streetSearchTerm, city, province]);

    const regionSelectOptions: SelectOption[] = useMemo(() => {
        const list: SelectOption[] = PH_REGIONS.map((r) => ({
            label: r.label,
            value: r.value,
        }));
        const current = String(region || '').trim();
        if (current && !list.some((opt) => opt.value === current)) {
            list.unshift({ label: current, value: current });
        }
        return list;
    }, [region]);

    const provinceSelectOptions: SelectOption[] = useMemo(() => {
        const names = getProvinceOptionsForRegion(region);
        const current = String(province || '').trim();
        const unique = current && !names.includes(current) ? [current, ...names] : names;
        return unique.map((name) => ({ label: name, value: name }));
    }, [region, province]);

    const citySelectOptions: SelectOption[] = useMemo(() => {
        const current = String(city || '').trim();
        const unique = current && !cities.includes(current) ? [current, ...cities] : cities;
        return unique.map((name) => ({ label: name, value: name }));
    }, [cities, city]);

    const streetBarangaySelectOptions: SelectOption[] = useMemo(() => {
        const options = buildStreetBarangayOptions(
            barangays,
            streetSearchTerm,
            onlineStreetSuggestions,
            street
        );
        return options.map((item) => ({ label: item, value: item }));
    }, [barangays, streetSearchTerm, onlineStreetSuggestions, street]);

    return {
        regionSelectOptions,
        provinceSelectOptions,
        citySelectOptions,
        streetBarangaySelectOptions,
        setStreetSearchTerm,
        isLoadingCities,
        isLoadingStreets,
    };
}

