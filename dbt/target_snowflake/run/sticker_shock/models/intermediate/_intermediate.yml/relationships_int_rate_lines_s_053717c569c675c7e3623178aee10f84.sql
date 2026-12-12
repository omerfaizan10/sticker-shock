
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.relationships_int_rate_lines_s_053717c569c675c7e3623178aee10f84
    
      
    ) dbt_internal_test