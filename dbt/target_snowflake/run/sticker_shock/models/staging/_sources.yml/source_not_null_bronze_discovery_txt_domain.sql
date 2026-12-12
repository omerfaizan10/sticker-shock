
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.source_not_null_bronze_discovery_txt_domain
    
      
    ) dbt_internal_test