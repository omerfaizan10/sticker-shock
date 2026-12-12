
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.accepted_values_shoppable_services_code_type__CPT__MS_DRG
    
      
    ) dbt_internal_test