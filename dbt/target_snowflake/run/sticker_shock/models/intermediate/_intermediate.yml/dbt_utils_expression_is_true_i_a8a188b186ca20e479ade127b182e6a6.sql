
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.dbt_utils_expression_is_true_i_a8a188b186ca20e479ade127b182e6a6
    
      
    ) dbt_internal_test