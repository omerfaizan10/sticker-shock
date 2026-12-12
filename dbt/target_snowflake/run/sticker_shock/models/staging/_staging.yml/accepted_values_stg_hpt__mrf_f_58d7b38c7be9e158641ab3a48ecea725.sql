
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.accepted_values_stg_hpt__mrf_f_58d7b38c7be9e158641ab3a48ecea725
    
      
    ) dbt_internal_test