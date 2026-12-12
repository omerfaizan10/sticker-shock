
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.source_accepted_values_bronze__7bac106b49d38ede6d1ed0efaad69080
    
      
    ) dbt_internal_test