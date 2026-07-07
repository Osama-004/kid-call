import AppError from "../utils/app-error.js";
import createSupabaseClient from "../utils/create-supabase-client.js";

export async function addKid(req, res, next) {
    const full_name = req.body.full_name;
    const user_id = req.body.user_id ?? req.user.id;
    const classroom = req.body.classroom;
    const is_confirmed = req.user.role === 'admin';

    const client = await createSupabaseClient();

    const {error} = await client.from('kids').insert({
        full_name,
        user_id,
        classroom,
        is_confirmed
    });

    if(error){
        throw new AppError("Could not add kid", 500, error);
    }

    return res.sendStatus(200);
}

export async function getKidsOf(req, res, next) {
    const client = await createSupabaseClient();
    const user_id = req.params.id;

    const { data, error } = await client.from("kids").select("*").eq("user_id", user_id);

    if(error){
        throw new AppError("Could not getting kids", 500, error);
    }

    res.send(data);
}

export async function getAllKids(req, res, next) {
    if(req.user.role !== 'admin') {
        throw new AppError("You are not allowed to access this resource", 403, error);
    }

    const client = await createSupabaseClient();

    const { data, error } = await client.from("kids").select("*");

    if(error){
        throw new AppError("Could not getting all kids", 500, error);
    }

    res.send(data);
}

export async function callKid(req, res, next) {
    const client = await createSupabaseClient();

    const kid_id = Number(req.params.id ?? req.body.kid_id);

    if (!kid_id) {
        throw new AppError("Kid id is required", 400);
    }

     const { data: kid, error: kidError } = await client
        .from("kids")
        .select("id")
        .eq("id", kid_id)
        .maybeSingle();

    if (kidError) {
        throw new AppError("Could not verify kid", 500, kidError);
    }

    if (!kid) {
        throw new AppError("Kid not found", 404);
    }

     const { data: existingCall, error: existingError } = await client
        .from("calls")
        .select("id")
        .eq("user_id", req.user.id)
        .eq("kid_id", kid_id)
        .maybeSingle();

    if (existingError) {
        throw new AppError("Could not check active calls", 500, existingError);
    }

    if (existingCall) {
         const { error } = await client
            .from("calls")
            .update({
                timestamp: new Date().toISOString(),
            })
            .eq("id", existingCall.id);

        if (error) {
            throw new AppError("Could not update call", 500, error);
        }
    } else {
         const { error } = await client
            .from("calls")
            .insert({
                user_id: req.user.id,
                kid_id,
                timestamp: new Date().toISOString(),
            });

        if (error) {
            throw new AppError("Could not create call", 500, error);
        }
    }

    return res.sendStatus(200);
}