
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_utils_expression_is_true_m_6277d57fbb957a547e75c9e268ee1da2
    
      
    ) dbt_internal_test