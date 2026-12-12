
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_utils_expression_is_true_m_3c7e53b9fe389a8fd6be0b5dd6d69423
    
      
    ) dbt_internal_test