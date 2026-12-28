using var run = await X16Test.Code("""
    .machine CommanderX16R40
    .org $810
        jsr init
        stp
        jsr update
        stp
    ...
    """).Run();          // to the first stp, after init

run.Run();               // on to the second, after update

run.Compare().Is("frame", 1).IgnoreVera().IgnoreVia().AssertNoOtherChanges();
