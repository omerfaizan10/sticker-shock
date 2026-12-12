
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.source_accepted_values_bronze__072d6ae08a652734f6dc7813929f4161
    
      
    ) dbt_internal_test