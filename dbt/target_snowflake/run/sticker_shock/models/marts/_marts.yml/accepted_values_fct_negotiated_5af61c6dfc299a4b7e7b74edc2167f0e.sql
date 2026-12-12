
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.accepted_values_fct_negotiated_5af61c6dfc299a4b7e7b74edc2167f0e
    
      
    ) dbt_internal_test