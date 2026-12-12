
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.accepted_values_mart_dq_hospit_a78126b549af23c62018513a2efa52e1
    
      
    ) dbt_internal_test