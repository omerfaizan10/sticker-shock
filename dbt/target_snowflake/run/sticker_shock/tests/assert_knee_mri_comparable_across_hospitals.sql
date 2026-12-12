
    
    select
      count(*) as failures,
      count(*) != 0 as should_warn,
      count(*) != 0 as should_error
    from (
      
        select *
        from STICKER_SHOCK.test_failures.assert_knee_mri_comparable_across_hospitals
    
      
    ) dbt_internal_test