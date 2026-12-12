
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.assert_every_selected_hospital_has_a_scorecard_row
    
      
    ) dbt_internal_test