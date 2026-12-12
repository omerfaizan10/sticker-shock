
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.accepted_values_fct_negotiated_39a9bbcc3799857fc3d1f96861a50dca
    
      
    ) dbt_internal_test