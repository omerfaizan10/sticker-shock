# Data quality and reconciliation report

Generated 2026-12-11T20:37:38 UTC from `data/warehouse.duckdb` and `dbt/target/run_results.json` (dbt 1.12.8). Regenerate with `make all`.

## Pipeline totals

- Hospitals selected: 28; reached the price mart: 27; file not retrievable: 1; file not parseable: 0.
- Bytes downloaded: 20.61 GB.
- MRF records read: 39,379,119; malformed: 67 (99.9998% parsed cleanly).
- Records carrying a CMS shoppable-service code (retained in bronze): 238,056.
- Rate lines in scope: 307,864; quarantined by blocking rules: 2,366; clean without a dollar amount (percentage or algorithm only): 51,734; in the price mart: 253,764; carrying at least one warning: 9,940.

## dbt test results

- Tests run: 90; by status: {'pass': 90}.
- Other nodes built: {'seed': 4, 'model': 29, 'snapshot': 2, 'exposure': 1}.

## Per hospital

| hospital | outcome | download | HTTP | bytes | layout | version | last updated | records | % parsed | lines in scope | quarantined | in mart | services (of 70) | header checks passed | of | failed checks |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| bayonne_uh | in_mart | ok | 200 | 286,152,286 | cms_csv_tall | 3.0.0 | 2026-08-17 | 1,218,794 | 100.00 | 14,453 | 0 | 13,958 | 67 | 17 | 17 |  |
| bellevue | in_mart | ok | 200 | 789,671,792 | cms_csv_tall | 3.0.0 | 2026-09-05 | 2,344,985 | 100.00 | 17,352 | 0 | 15,564 | 69 | 16 | 17 | cms_file_naming_convention |
| bergen_new_bridge | in_mart | ok | 200 | 4,957,870 | cms_csv_tall | 3.0.0 | 2025-12-29 | 529,560 | 100.00 | 6,047 | 0 | 5,686 | 70 | 16 | 17 | cms_file_naming_convention |
| bronxcare_concourse | in_mart | ok | 200 | 46,126,691 | cms_csv_wide | 3.0.0 | 2026-04-17 | 9,785 | 100.00 | 16,828 | 0 | 16,814 | 49 | 16 | 17 | last_updated_on_iso_8601 |
| cbmc_livingston | in_mart | ok | 200 | 434,070,222 | cms_json | 3.0.0 | 2026-03-04 | 273,319 | 100.00 | 7,615 | 4 | 4,754 | 68 | 17 | 17 |  |
| clara_maass | in_mart | ok | 200 | 448,301,783 | cms_json | 3.0.0 | 2026-03-04 | 275,864 | 100.00 | 8,018 | 0 | 5,145 | 68 | 17 | 17 |  |
| englewood_hospital | in_mart | ok | 200 | 952,572,174 | cms_csv_tall | 3.0.0 | 2026-02-02 | 2,463,983 | 100.00 | 4,959 | 0 | 4,564 | 68 | 16 | 17 | cms_file_naming_convention |
| hoboken_uh | in_mart | ok | 200 | 191,019,559 | cms_csv_tall | 3.0.0 | 2026-08-17 | 750,841 | 100.00 | 12,177 | 0 | 11,747 | 63 | 17 | 17 |  |
| holy_name | in_mart | ok | 200 | 315,130,431 | cms_csv_tall | 3.0.0 | 2026-10-23 | 1,167,581 | 100.00 | 4,768 | 0 | 2,750 | 69 | 17 | 17 |  |
| hss_main | in_mart | ok | 200 | 4,869,712,272 | cms_json | 3.0.0 | 2026-04-01 | 164,569 | 100.00 | 5,823 | 0 | 4,982 | 39 | 17 | 17 |  |
| humc_hackensack | in_mart | ok | 200 | 3,166,694,034 | cms_csv_tall | 3.0.0 | 2026-12-31 | 6,987,234 | 100.00 | 8,007 | 0 | 7,684 | 66 | 16 | 17 | last_updated_on_not_in_future |
| jcmc_jersey_city | in_mart | ok | 200 | 399,020,097 | cms_json | 3.0.0 | 2026-03-04 | 207,736 | 100.00 | 6,891 | 4 | 4,919 | 70 | 17 | 17 |  |
| lenox_hill | in_mart | ok | 200 | 30,869,651 | cms_json | 3.0.0 | 2026-03-31 | 116,469 | 100.00 | 4,815 | 0 | 4,815 | 69 | 16 | 17 | cms_file_naming_convention |
| maimonides | in_mart | ok | 200 | 140,292,325 | cms_json | 3.0.0 | 2026-04-01 | 85,830 | 100.00 | 5,619 | 0 | 4,466 | 69 | 16 | 17 | cms_file_naming_convention |
| montefiore_mc | in_mart | ok | 200 | 547,541,001 | cms_csv_tall | 3.0.0 | 2026-09-28 | 3,502,181 | 100.00 | 18,245 | 0 | 18,071 | 69 | 16 | 17 | no_malformed_rows |
| morristown_mc | in_mart | ok | 200 | 1,333,711,405 | cms_csv_tall | 3.0.0 | 2026-04-01 | 4,230,853 | 100.00 | 26,460 | 72 | 18,530 | 62 | 16 | 17 | last_updated_on_iso_8601 |
| mount_sinai_hospital | not_retrievable | http_error | 403 |  |  |  |  |  |  | 0 | 0 | 0 | 0 |  |  |  |
| nbimc_newark | in_mart | ok | 200 | 448,689,347 | cms_json | 3.0.0 | 2026-03-04 | 274,846 | 100.00 | 7,943 | 46 | 5,054 | 70 | 17 | 17 |  |
| nyp_hospital | in_mart | ok | 200 | 4,002,128 | cms_json | 3.0.0 | 2026-03-31 | 116,888 | 100.00 | 2,997 | 0 | 2,808 | 63 | 17 | 17 |  |
| nyu_tisch | in_mart | ok | 200 | 482,303,807 | cms_csv_wide | 3.0.0 | 2026-01-01 | 12,382 | 100.00 | 37,969 | 2,112 | 34,298 | 60 | 17 | 17 |  |
| overlook_mc | in_mart | ok | 200 | 859,692,389 | cms_csv_tall | 3.0.0 | 2026-04-01 | 2,640,500 | 100.00 | 23,651 | 66 | 16,199 | 61 | 16 | 17 | last_updated_on_iso_8601 |
| palisades_mc | in_mart | ok | 200 | 3,079,209,195 | cms_csv_tall | 3.0.0 | 2026-12-31 | 6,182,124 | 100.00 | 6,985 | 0 | 6,835 | 66 | 16 | 17 | last_updated_on_not_in_future |
| rumc_staten_island | in_mart | ok | 200 | 273,986,499 | cms_csv_tall | 3.0.0 | 2026-08-06 | 773,823 | 100.00 | 15,267 | 0 | 12,627 | 69 | 16 | 17 | cms_file_naming_convention |
| siuh_staten_island | in_mart | ok | 200 | 31,142,173 | cms_json | 3.0.0 | 2026-03-31 | 116,816 | 100.00 | 4,817 | 0 | 4,817 | 69 | 16 | 17 | cms_file_naming_convention |
| st_josephs_paterson | in_mart | ok | 200 | 1,141,301,972 | cms_csv_tall | 3.0.0 | 2026-04-24 | 4,428,000 | 100.00 | 30,977 | 0 | 17,929 | 70 | 17 | 17 |  |
| trinitas_elizabeth | in_mart | ok | 200 | 218,457,793 | cms_json | 3.0.0 | 2026-03-04 | 128,642 | 100.00 | 4,238 | 0 | 3,867 | 70 | 17 | 17 |  |
| uh_newark | in_mart | ok | 200 | 62,507,014 | cms_csv_tall | 3.0.0 | 2026-11-13 | 276,215 | 100.00 | 2,940 | 0 | 2,940 | 64 | 17 | 17 |  |
| valley_hospital | in_mart | ok | 200 | 57,613,201 | cms_csv_wide | 3.0.0 | 2026-05-06 | 99,299 | 100.00 | 2,003 | 62 | 1,941 | 58 | 16 | 17 | last_updated_on_iso_8601 |

## Issues caught before the mart (rate-line level)

| issue | severity | rate lines | hospitals |
|---|---|---|---|
| payer_rate_missing | blocking | 2,174 | 2 |
| methodology_invalid | blocking | 705 | 2 |
| drg_type_ambiguous | blocking | 138 | 2 |
| conflicting_rates_same_plan | blocking | 54 | 3 |
| nonstandard_field_name | warning | 9,632 | 2 |
| dollar_outside_file_minmax | warning | 308 | 1 |

## File-level compliance checks

| check | files failing | files checked | failing hospitals |
|---|---|---|---|
| cms_file_naming_convention | 7 | 27 | bellevue, bergen_new_bridge, englewood_hospital, lenox_hill, maimonides, rumc_staten_island, siuh_staten_island |
| last_updated_on_iso_8601 | 4 | 27 | bronxcare_concourse, morristown_mc, overlook_mc, valley_hospital |
| last_updated_on_not_in_future | 2 | 27 | humc_hackensack, palisades_mc |
| no_malformed_rows | 1 | 27 | montefiore_mc |
| attestation_true | 0 | 27 |  |
| attester_name_present | 0 | 27 |  |
| cms_template_layout | 0 | 27 |  |
| hospital_address_present | 0 | 27 |  |
| hospital_name_present | 0 | 27 |  |
| last_updated_on_valid_date | 0 | 27 |  |
| license_present | 0 | 27 |  |
| location_name_present | 0 | 27 |  |
| no_duplicate_headers | 0 | 27 |  |
| template_version_present | 0 | 27 |  |
| template_version_v3 | 0 | 27 |  |
| type_2_npi_present | 0 | 27 |  |
| updated_within_12_months | 0 | 27 |  |

## Headline: MRI of a lower-extremity joint (CPT 73721), outpatient or both settings

| hospital | miles from Newark | setting | rates | payers | lowest | median | highest | cash price |
|---|---|---|---|---|---|---|---|---|
| Maimonides Medical Center | 11.20 | both | 72 | 16 | 13.23 | 63.17 | 141.23 |  |
| Montefiore Medical Center | 18.50 | both | 176 | 33 | 35.41 | 78.22 | 1,470.08 | 1,602.39 |
| St. Joseph's University Medical Center | 11.80 | both | 65 | 13 | 51.26 | 188.85 | 926.53 |  |
| Richmond University Medical Center | 7.60 | outpatient | 66 | 20 | 2.35 | 297.84 | 4,901.21 |  |
| BronxCare Hospital Center (Concourse) | 15.80 | both | 111 | 111 | 93.46 | 330.02 | 742.54 | 611.64 |
| Maimonides Medical Center | 11.20 | outpatient | 21 | 11 | 291.89 | 348.46 | 905.44 |  |
| Newark Beth Israel Medical Center | 2.60 | outpatient | 91 | 12 | 111.43 | 368.20 | 3,317.00 |  |
| Jersey City Medical Center | 6.60 | outpatient | 91 | 12 | 140.08 | 368.20 | 3,317.00 |  |
| Trinitas Regional Medical Center | 5.40 | outpatient | 68 | 12 | 108.24 | 368.20 | 1,472.05 |  |
| Clara Maass Medical Center | 3.70 | outpatient | 90 | 12 | 271.19 | 368.20 | 2,166.00 |  |
| Overlook Medical Center | 9.50 | outpatient | 142 | 127 | 228.00 | 376.00 | 1,852.00 | 322.54 |
| Morristown Medical Center | 15.80 | outpatient | 162 | 144 | 228.00 | 376.00 | 1,852.00 | 322.54 |
| Cooperman Barnabas Medical Center | 7.10 | outpatient | 82 | 12 | 271.19 | 406.41 | 3,317.00 |  |
| Bergen New Bridge Medical Center | 16.70 | outpatient | 77 | 16 | 89.17 | 476.83 | 1,092.73 | 401.93 |
| Staten Island University Hospital | 11.20 | outpatient | 72 | 17 | 277.70 | 494.90 | 3,387.00 | 574.79 |
| Montefiore Medical Center | 18.50 | outpatient | 69 | 26 | 212.80 | 505.00 | 26,778.60 |  |
| The Valley Hospital | 17.00 | both | 240 | 11 | 224.97 | 507.77 | 1,992.00 | 1,330.20 |
| NYU Langone Tisch Hospital | 10.50 | both | 406 | 21 | 135.26 | 509.47 | 6,325.51 | 1,201.85 |
| Englewood Hospital | 16.10 | outpatient | 92 | 42 | 72.34 | 512.11 | 7,783.00 | 414.60 |
| Bellevue Hospital | 10.40 | outpatient | 304 | 36 | 1.00 | 562.43 | 1,787.00 | 286.04 |
| University Hospital (Newark) | 1.10 | both | 78 | 16 | 103.81 | 565.57 | 1,821.59 | 326.21 |
| Hoboken University Hospital | 7.40 | outpatient | 21 | 13 | 269.30 | 568.20 | 6,130.00 |  |
| Lenox Hill Hospital | 11.50 | outpatient | 72 | 17 | 274.88 | 570.22 | 3,387.00 | 574.79 |
| Holy Name Medical Center | 13.50 | outpatient | 170 | 28 | 255.12 | 580.50 | 4,762.79 | 500.00 |
| Morristown Medical Center | 15.80 | both | 228 | 203 | 228.00 | 587.00 | 4,469.00 | 322.54 |
| Overlook Medical Center | 9.50 | both | 206 | 184 | 228.00 | 587.00 | 4,390.00 | 322.54 |
| Bayonne University Hospital | 5.50 | outpatient | 21 | 13 | 269.30 | 638.88 | 6,162.00 |  |
| NewYork-Presbyterian Hospital | 14.40 | outpatient | 49 | 25 | 271.73 | 679.29 | 4,235.64 | 3,379.50 |
| St. Joseph's University Medical Center | 11.80 | outpatient | 462 | 21 | 283.47 | 692.84 | 6,443.00 | 5,073.50 |
| Palisades Medical Center | 10.20 | outpatient | 40 | 20 | 283.47 | 740.03 | 4,765.00 | 283.47 |
| Hackensack University Medical Center | 12.20 | outpatient | 46 | 24 | 226.77 | 970.82 | 4,765.00 | 283.47 |
| Hospital for Special Surgery | 11.80 | both | 243 | 31 | 48.74 | 1,269.87 | 2,115.00 | 2,184.80 |

## Price spread across hospitals (services with rates at 5 or more hospitals)

Each hospital contributes its median clean negotiated rate. p75/p25 is the robust figure; max/min is shown because it is what a patient could actually hit.

| service | codes | hospitals | p25 | median | p75 | p75/p25 | lowest | highest | max/min |
|---|---|---|---|---|---|---|---|---|---|
| Routine ECG | 93000 | 19 | 24.42 | 92.30 | 227.19 | 9.30 | 12.12 | 284.00 | 23.43 |
| Spinal fusion except cervical without MCC | 460 | 13 | 6,966.00 | 35,230.55 | 54,959.42 | 7.89 | 5,944.00 | 101,400.30 | 17.06 |
| Office consultation 40 min | 99243 | 26 | 71.26 | 150.00 | 360.20 | 5.05 | 62.60 | 622.05 | 9.94 |
| Office consultation 60 min | 99244 | 24 | 103.26 | 265.34 | 464.35 | 4.50 | 91.10 | 714.85 | 7.85 |
| Preventive visit 18 to 39 | 99385 | 25 | 75.00 | 148.50 | 261.00 | 3.48 | 26.93 | 622.05 | 23.10 |
| Shoulder arthroscopy decompression | 29826 | 26 | 2,330.86 | 3,772.00 | 7,629.25 | 3.27 | 144.73 | 12,899.43 | 89.13 |
| Sleep study | 95810 | 26 | 1,287.28 | 2,194.76 | 3,964.00 | 3.08 | 126.91 | 7,208.80 | 56.80 |
| Comprehensive metabolic panel | 80053 | 26 | 13.08 | 22.97 | 39.36 | 3.01 | 5.81 | 155.00 | 26.68 |
| Urinalysis with microscopy | 81000, 81001 | 26 | 4.04 | 6.18 | 12.03 | 2.98 | 2.21 | 105.00 | 47.51 |
| CBC with differential | 85025 | 26 | 8.52 | 15.56 | 25.12 | 2.95 | 4.27 | 119.00 | 27.87 |
| YAG laser capsulotomy | 66821 | 23 | 908.50 | 2,489.00 | 2,644.00 | 2.91 | 375.39 | 7,918.00 | 21.09 |
| Preventive visit 40 to 64 | 99386 | 23 | 92.37 | 173.41 | 252.79 | 2.74 | 32.95 | 630.32 | 19.13 |
| Hepatic function panel | 80076 | 26 | 10.14 | 16.36 | 27.71 | 2.73 | 4.49 | 144.05 | 32.08 |
| Basic metabolic panel | 80048 | 26 | 10.47 | 16.50 | 28.38 | 2.71 | 4.65 | 144.05 | 30.98 |
| Upper GI endoscopy with biopsy | 43239 | 26 | 1,111.14 | 1,927.30 | 2,987.00 | 2.69 | 109.78 | 7,918.00 | 72.13 |
| Diagnostic colonoscopy | 45378 | 26 | 1,160.85 | 1,938.32 | 3,039.25 | 2.62 | 180.98 | 7,918.00 | 43.75 |
| Urinalysis without microscopy | 81002, 81003 | 26 | 3.48 | 4.65 | 9.05 | 2.60 | 1.91 | 105.00 | 54.97 |
| Prothrombin time | 85610 | 27 | 4.70 | 7.60 | 12.02 | 2.56 | 2.36 | 105.00 | 44.49 |
| PSA | 84153, 84154 | 26 | 19.75 | 35.93 | 48.45 | 2.45 | 10.11 | 144.05 | 14.25 |
| Colonoscopy with endoscopic ultrasound | 45391 | 23 | 1,435.06 | 2,640.39 | 3,503.50 | 2.44 | 1,368.11 | 7,918.00 | 5.79 |
| Renal function panel | 80069 | 24 | 9.00 | 16.05 | 21.61 | 2.40 | 4.77 | 118.98 | 24.94 |
| Lipid panel | 80061 | 26 | 16.61 | 26.82 | 39.11 | 2.35 | 7.36 | 155.00 | 21.06 |
| CBC | 85027 | 26 | 8.02 | 12.62 | 18.84 | 2.35 | 3.56 | 115.77 | 32.52 |
| PTT | 85730 | 26 | 7.45 | 12.02 | 17.23 | 2.31 | 3.31 | 122.00 | 36.86 |
| Upper GI endoscopy | 43235 | 26 | 1,195.56 | 2,037.45 | 2,677.25 | 2.24 | 128.35 | 6,610.00 | 51.50 |
| TSH | 84443 | 26 | 20.84 | 33.98 | 46.06 | 2.21 | 9.24 | 155.00 | 16.77 |
| Lumbar epidural injection | 62322, 62323 | 27 | 1,171.67 | 1,735.30 | 2,586.00 | 2.21 | 799.72 | 6,153.00 | 7.69 |
| Colonoscopy with biopsy | 45380 | 26 | 1,398.10 | 2,125.98 | 3,041.27 | 2.18 | 179.57 | 7,918.00 | 44.09 |
| Colonoscopy with polyp removal | 45385 | 26 | 1,405.05 | 2,135.49 | 3,041.27 | 2.16 | 278.74 | 7,918.00 | 28.41 |
| Physical therapy exercise | 97110 | 26 | 81.43 | 126.15 | 170.00 | 2.09 | 29.53 | 235.68 | 7.98 |
| Cervical spinal fusion without CC or MCC | 473 | 26 | 24,575.51 | 37,384.89 | 49,396.06 | 2.01 | 5,944.00 | 71,339.90 | 12.00 |
| Left heart catheterization | 93452 | 26 | 3,995.01 | 6,816.75 | 8,033.11 | 2.01 | 306.91 | 13,848.45 | 45.12 |
| Uterine procedure non-malignant without CC or MCC | 743 | 25 | 12,507.54 | 18,274.12 | 24,760.03 | 1.98 | 5,944.00 | 43,856.69 | 7.38 |
| Hip or knee replacement without MCC | 470 | 26 | 19,436.80 | 30,897.32 | 38,230.17 | 1.97 | 5,944.00 | 68,940.00 | 11.60 |
| Diagnostic mammogram one breast | 77065 | 25 | 143.33 | 211.48 | 280.73 | 1.96 | 40.80 | 1,147.50 | 28.13 |
| Lumbar nerve root injection | 64483 | 27 | 1,381.37 | 2,106.27 | 2,688.50 | 1.95 | 153.78 | 6,153.00 | 40.01 |
| New patient visit 30 min | 99203 | 25 | 194.00 | 321.48 | 367.64 | 1.90 | 102.24 | 622.05 | 6.08 |
| Cataract surgery with lens | 66984 | 24 | 2,685.92 | 3,432.22 | 5,105.69 | 1.90 | 697.65 | 13,455.00 | 19.29 |
| Diagnostic mammogram both breasts | 77066 | 26 | 182.21 | 250.44 | 344.29 | 1.89 | 49.37 | 1,147.50 | 23.24 |
| Obstetric panel | 80055 | 19 | 37.05 | 47.81 | 68.28 | 1.84 | 26.30 | 308.85 | 11.74 |
| Screening mammogram | 77067 | 26 | 157.95 | 211.16 | 289.94 | 1.84 | 38.73 | 1,147.50 | 29.63 |
| New patient visit 60 min | 99205 | 25 | 325.60 | 469.38 | 596.50 | 1.83 | 155.84 | 764.22 | 4.90 |
| Abdominal ultrasound | 76700 | 27 | 172.98 | 219.83 | 316.01 | 1.83 | 37.48 | 864.00 | 23.05 |
| Group psychotherapy | 90853 | 25 | 120.69 | 173.44 | 219.26 | 1.82 | 32.21 | 357.60 | 11.10 |
| New patient visit 45 min | 99204 | 25 | 286.40 | 410.04 | 480.19 | 1.68 | 152.15 | 631.46 | 4.15 |
| Family psychotherapy with patient | 90847 | 25 | 210.87 | 311.34 | 350.71 | 1.66 | 121.37 | 589.03 | 4.85 |
| MRI lumbar spine | 72148 | 27 | 368.20 | 506.26 | 612.94 | 1.66 | 65.36 | 1,474.28 | 22.56 |
| CT pelvis with contrast | 72193 | 27 | 287.91 | 381.30 | 476.33 | 1.65 | 49.31 | 856.98 | 17.38 |
| Psychotherapy 60 min | 90837 | 26 | 212.44 | 273.66 | 346.78 | 1.63 | 171.14 | 1,020.84 | 5.96 |
| CT head without contrast | 70450 | 27 | 210.62 | 259.23 | 337.30 | 1.60 | 40.77 | 856.98 | 21.02 |
| MRI knee or other leg joint | 73721 | 27 | 368.20 | 512.11 | 587.00 | 1.59 | 63.17 | 1,269.87 | 20.10 |
| Transvaginal ultrasound | 76830 | 26 | 156.83 | 205.13 | 248.96 | 1.59 | 54.50 | 341.81 | 6.27 |
| Knee arthroscopy meniscectomy | 29881 | 27 | 3,821.05 | 4,621.91 | 6,053.00 | 1.58 | 707.67 | 15,576.00 | 22.01 |
| Tonsillectomy and adenoidectomy under 12 | 42820 | 26 | 4,493.50 | 6,864.06 | 7,036.45 | 1.57 | 350.71 | 11,308.00 | 32.24 |
| Prostate biopsy | 55700 | 24 | 2,298.09 | 3,209.88 | 3,568.62 | 1.55 | 142.96 | 18,632.00 | 130.33 |
| Cardiac valve procedure with cath and MCC | 216 | 24 | 119,002.45 | 149,690.93 | 182,854.03 | 1.54 | 5,944.00 | 315,685.00 | 53.11 |
| MRI brain with and without contrast | 70553 | 27 | 602.39 | 743.51 | 913.46 | 1.52 | 113.29 | 1,535.41 | 13.55 |
| Psychotherapy 45 min | 90834 | 26 | 210.87 | 268.55 | 309.91 | 1.47 | 90.26 | 675.84 | 7.49 |
| Cesarean delivery global care | 59510 | 18 | 2,797.07 | 3,277.64 | 4,116.67 | 1.47 | 953.57 | 19,421.00 | 20.37 |
| Family psychotherapy without patient | 90846 | 25 | 198.00 | 224.00 | 288.75 | 1.46 | 117.97 | 524.99 | 4.45 |
| Psychotherapy 30 min | 90832 | 26 | 191.75 | 242.11 | 269.65 | 1.41 | 60.61 | 450.96 | 7.44 |
| Obstetric ultrasound | 76805 | 26 | 170.39 | 202.07 | 239.69 | 1.41 | 48.70 | 341.97 | 7.02 |
| CT abdomen and pelvis with contrast | 74177 | 27 | 493.70 | 574.65 | 692.22 | 1.40 | 79.84 | 1,138.41 | 14.26 |
| Laparoscopic prostatectomy | 55866 | 26 | 9,114.62 | 11,816.58 | 12,628.52 | 1.39 | 1,263.45 | 19,774.00 | 15.65 |
| X-ray lower back 4+ views | 72110 | 27 | 125.95 | 143.22 | 172.89 | 1.37 | 11.45 | 336.99 | 29.43 |
| Vaginal delivery global care | 59400 | 20 | 2,924.37 | 3,281.16 | 3,879.00 | 1.33 | 64.80 | 19,421.00 | 299.71 |
| VBAC global care | 59610 | 16 | 3,074.09 | 3,470.30 | 3,961.25 | 1.29 | 2,393.87 | 19,421.00 | 8.11 |
| Breast lesion excision | 19120 | 27 | 4,282.40 | 4,509.59 | 5,323.80 | 1.24 | 620.24 | 11,659.00 | 18.80 |
| Inguinal hernia repair | 49505 | 27 | 4,156.03 | 4,379.97 | 5,130.00 | 1.23 | 614.34 | 15,576.00 | 25.35 |
| Laparoscopic gallbladder removal | 47562 | 26 | 6,870.89 | 7,410.40 | 8,305.05 | 1.21 | 720.58 | 19,421.00 | 26.95 |
