
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.source_relationships_bronze_mr_8dd062ef05d5ccc0d4755bc21e41e64d
    
      
    ) dbt_internal_test